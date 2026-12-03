"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FIELD_H, FIELD_W, formatScore, formatTime } from "@/lib/gm/data"
import { createGame, dropHook, step, throwDynamite, type GameState } from "@/lib/gm/engine"
import { render } from "@/lib/gm/render"
import { usePiAuth } from "@/contexts/pi-auth-context"
import {
  consumeBooster,
  EMPTY_BOOSTER_INVENTORY,
  getBoosterInventory,
  GOLD_MINER_BOOSTERS,
  purchaseBooster,
  type BoosterInventory,
  type GoldMinerBoosterType,
} from "@/lib/pi-payment"
import {
  Button,
  IconArrowDown,
  IconBomb,
  IconClock,
  IconPause,
  IconPlay,
  IconSparkle,
  IconTarget,
  ProgressBar,
  cx,
} from "@/components/gm/ui"

interface Snapshot {
  score: number
  target: number
  timeLeft: number
  dynamite: number
  fastGrabs: number
  goldMultiplier: number
  level: number
  canDrop: boolean
  hasLoad: boolean
  banner: string | null
}

function snapshotOf(s: GameState): Snapshot {
  return {
    score: s.score,
    target: s.plan.target,
    timeLeft: s.timeLeft,
    dynamite: s.dynamite,
    fastGrabs: s.fastGrabs,
    goldMultiplier: s.goldMultiplier,
    level: s.plan.level,
    canDrop: s.phase === "swing" && s.status === "playing",
    hasLoad: s.phase === "pull" && !!s.grabbed,
    banner: s.banner,
  }
}

export function GameScreen({
  level,
  carryScore,
  seed,
  onCleared,
  onFailed,
  onQuit,
  goldMultiplier,
  onActivateGoldX2,
  bonusBombs,
  onActivateBomb,
  onUseBoosterBomb,
}: {
  level: number
  carryScore: number
  seed: number
  onCleared: (levelScore: number) => void
  onFailed: (levelScore: number) => void
  onQuit: () => void
  goldMultiplier: number
  onActivateGoldX2: () => void
  bonusBombs: number
  onActivateBomb: () => void
  onUseBoosterBomb: () => void
}) {
  const { sdk, accessToken } = usePiAuth()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [boosterOpen, setBoosterOpen] = useState(false)
  const [boosterInventory, setBoosterInventory] = useState<BoosterInventory>(EMPTY_BOOSTER_INVENTORY)
  const [boosterBusy, setBoosterBusy] = useState<GoldMinerBoosterType | null>(null)
  const [boosterMessage, setBoosterMessage] = useState("")
  const bonusBombsRef = useRef(bonusBombs)
  bonusBombsRef.current = bonusBombs
  const gameRef = useRef<GameState>(createGame(level, seed, bonusBombs))
  const [hud, setHud] = useState<Snapshot>(() => snapshotOf(gameRef.current))
  const [paused, setPaused] = useState(false)
  const [outcome, setOutcome] = useState<"none" | "cleared" | "over">("none")
  const pausedRef = useRef(false)
  const doneRef = useRef(false)
  const clearedRef = useRef(onCleared)
  const failedRef = useRef(onFailed)

  clearedRef.current = onCleared
  failedRef.current = onFailed
  gameRef.current.goldMultiplier = goldMultiplier
  pausedRef.current = paused || outcome !== "none"

  // fresh level whenever the level or seed changes
  useEffect(() => {
    gameRef.current = createGame(level, seed, bonusBombsRef.current)
    doneRef.current = false
    setOutcome("none")
    setPaused(false)
    gameRef.current.goldMultiplier = goldMultiplier
    setHud(snapshotOf(gameRef.current))
  }, [level, seed])

  useEffect(() => {
    if (!accessToken) return
    let active = true
    getBoosterInventory(accessToken)
      .then((inventory) => { if (active) setBoosterInventory(inventory) })
      .catch((error) => console.warn("[Gold Miner] Booster inventory unavailable:", error))
    return () => { active = false }
  }, [accessToken])

  const buyBooster = async (type: GoldMinerBoosterType) => {
    if (!sdk || boosterBusy) return
    setBoosterBusy(type)
    setBoosterMessage("Opening Pi payment…")
    try {
      await purchaseBooster(sdk, type)
      const inventory = accessToken ? await getBoosterInventory(accessToken) : boosterInventory
      setBoosterInventory(inventory)
      setBoosterMessage("Payment verified. Booster added to your inventory.")
    } catch (error) {
      setBoosterMessage(error instanceof Error ? error.message : "Pi payment failed.")
    } finally {
      setBoosterBusy(null)
    }
  }

  const useBooster = async (type: GoldMinerBoosterType) => {
    if (!accessToken || boosterBusy || boosterInventory[type] < 1) return
    if (type === "gold_x2" && goldMultiplier >= 2) return
    setBoosterBusy(type)
    setBoosterMessage("Verifying Booster…")
    try {
      const quantity = await consumeBooster(accessToken, type)
      setBoosterInventory((current) => ({ ...current, [type]: quantity }))
      if (type === "time_15s") {
        if (gameRef.current.status === "playing") gameRef.current.timeLeft += 15
      } else if (type === "gold_x2") {
        onActivateGoldX2()
      } else if (type === "bomb_1") {
        gameRef.current.dynamite += 1
        gameRef.current.boosterBombs += 1
        onActivateBomb()
      }
      setBoosterMessage(`${GOLD_MINER_BOOSTERS[type].label} activated.`)
    } catch (error) {
      setBoosterMessage(error instanceof Error ? error.message : "Unable to use Booster.")
    } finally {
      setBoosterBusy(null)
    }
  }

  /* --------------------------- animation loop --------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let raf = 0
    let last = performance.now()
    let hudAt = 0

    const resize = () => {
      const dpr = Math.min(2.5, window.devicePixelRatio || 1)
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0) return
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = gameRef.current

      if (!pausedRef.current) step(s, dt)

      const scale = canvas.width / FIELD_W
      ctx.setTransform(scale, 0, 0, canvas.height / FIELD_H, 0, 0)
      render(ctx, s, now / 1000)

      if (now - hudAt > 90) {
        hudAt = now
        setHud(snapshotOf(s))
      }

      if (!doneRef.current && s.status !== "playing") {
        doneRef.current = true
        if (s.status === "cleared") {
          setOutcome("cleared")
          window.setTimeout(() => clearedRef.current(s.score), 1500)
        } else {
          setOutcome("over")
          window.setTimeout(() => failedRef.current(s.score), 900)
        }
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  /* ------------------------------- input ------------------------------- */
  const drop = useCallback(() => {
    if (pausedRef.current) return
    dropHook(gameRef.current)
  }, [])

  const blast = useCallback(() => {
    if (pausedRef.current) return
    const state = gameRef.current
    const hadBaseBomb = state.baseDynamite > 0
    const before = state.dynamite
    throwDynamite(state)
    if (state.dynamite < before && !hadBaseBomb) onUseBoosterBomb()
  }, [onUseBoosterBomb])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === " " || e.code === "Space") {
        e.preventDefault()
        drop()
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        blast()
      } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        setPaused((v) => !v)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [drop, blast])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") setPaused(true)
    }
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [])

  const total = carryScore + hud.score
  const pct = hud.target > 0 ? (hud.score / hud.target) * 100 : 0
  const lowTime = hud.timeLeft <= 10

  return (
    <main className="gm-app-bg gm-safe-bottom flex min-h-[100dvh] flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 px-3 pb-3 pt-3">
        {/* HUD */}
        <div className="rounded-2xl border-2 border-[color:var(--gm-line)] bg-card px-3 py-2.5 shadow-[0_4px_0_rgba(0,0,0,0.25)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="gm-display rounded-lg bg-primary px-2.5 py-1 text-sm text-primary-foreground">
                Level {hud.level}
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-foreground/70">
                <IconTarget className="h-3.5 w-3.5" />
                <span className="gm-nums">{formatScore(hud.target)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cx(
                  "gm-nums flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold",
                  lowTime ? "bg-destructive text-primary-foreground" : "bg-secondary text-foreground",
                )}
              >
                <IconClock className="h-4 w-4" />
                {formatTime(hud.timeLeft)}
              </span>
              <button
                type="button"
                onClick={() => { setBoosterMessage(""); setBoosterOpen(true) }}
                aria-label="Open Boosters"
                className="gm-press rounded-lg border-2 border-[color:var(--gm-line)] bg-accent px-2 py-1 text-xs font-bold text-accent-foreground"
              >
                Boosters
              </button>
              <button
                type="button"
                onClick={() => setPaused((v) => !v)}
                aria-label={paused ? "Resume game" : "Pause game"}
                className="gm-press flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[color:var(--gm-line)] bg-secondary text-foreground"
              >
                {paused ? <IconPlay className="h-4 w-4" /> : <IconPause className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground/60">Score</p>
              <p className="gm-display gm-nums text-2xl leading-none text-primary">{formatScore(hud.score)}</p>
            </div>
            <div className="flex items-center gap-2">
              {hud.goldMultiplier > 1 ? (
                <span className="rounded-full bg-primary px-2 py-1 text-[11px] font-bold text-primary-foreground">Gold ×2</span>
              ) : null}
              {hud.fastGrabs > 0 ? (
                <span className="gm-anim-pop flex items-center gap-1 rounded-full bg-accent px-2 py-1 text-[11px] font-bold text-accent-foreground">
                  <IconSparkle className="h-3 w-3" />
                  Fast x{hud.fastGrabs}
                </span>
              ) : null}
              <span className="gm-nums text-xs font-semibold text-foreground/70">
                Total {formatScore(total)}
              </span>
            </div>
          </div>
          <div className="mt-2">
            <ProgressBar pct={pct} />
          </div>
        </div>

        {/* Stage */}
        <div className="gm-stage relative flex-1" style={{ minHeight: 300 }}>
          <canvas
            ref={canvasRef}
            className="gm-canvas absolute inset-0"
            onPointerDown={(e) => {
              e.preventDefault()
              drop()
            }}
            aria-label="Mine shaft. Tap to drop the hook."
            role="img"
          />

          {boosterOpen ? (
            <div className="absolute inset-2 z-20 flex flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-[color:var(--gm-line)] bg-card/95 p-3 shadow-xl backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Booster shop">
              <div className="flex items-center justify-between gap-2">
                <div><h2 className="gm-display text-xl">Boosters</h2><p className="text-[11px] text-foreground/60">Purchase for 0.1 Pi or use an item you own</p></div>
                <button type="button" onClick={() => setBoosterOpen(false)} className="rounded-lg border border-[color:var(--gm-line)] px-3 py-1 text-sm font-bold">Close</button>
              </div>
              {(["time_15s", "gold_x2", "bomb_1"] as GoldMinerBoosterType[]).map((type) => (
                <div key={type} className="rounded-xl border border-[color:var(--gm-line)] bg-background/80 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="font-bold">{GOLD_MINER_BOOSTERS[type].label}</p><p className="text-xs text-foreground/65">{GOLD_MINER_BOOSTERS[type].description}</p><p className="mt-1 text-xs font-semibold">Owned: {boosterInventory[type]}</p></div>
                    <div className="flex shrink-0 flex-col gap-1.5">
                      <button type="button" disabled={!!boosterBusy || !sdk} onClick={() => void buyBooster(type)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50">{boosterBusy === type ? "Processing…" : "Buy · 0.1 Pi"}</button>
                      <button type="button" disabled={!!boosterBusy || boosterInventory[type] < 1 || (type === "gold_x2" && goldMultiplier >= 2)} onClick={() => void useBooster(type)} className="rounded-lg border border-[color:var(--gm-line)] px-3 py-1.5 text-xs font-bold disabled:opacity-40">Use</button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="rounded-lg bg-secondary/70 p-2 text-xs text-foreground/70">Rewarded Ads are temporarily unavailable until the Pi reward can be verified securely by the server.</div>
              {boosterMessage ? <p className="text-center text-xs font-semibold" aria-live="polite">{boosterMessage}</p> : null}
            </div>
          ) : null}

          {paused && outcome === "none" ? (
            <div className="gm-anim-fade-in absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[rgba(28,16,8,0.78)] px-6 text-center">
              <h2 className="gm-display text-2xl">Paused</h2>
              <p className="text-sm text-foreground/75">Take a breath — the mine will wait.</p>
              <div className="flex flex-col gap-2">
                <Button onClick={() => setPaused(false)} size="lg">
                  <IconPlay className="h-4 w-4" />
                  Resume
                </Button>
                <Button variant="outline" onClick={onQuit}>
                  Give up
                </Button>
              </div>
            </div>
          ) : null}

          {outcome === "cleared" ? (
            <div className="gm-anim-fade-in absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[rgba(28,16,8,0.8)] px-6 text-center">
              <span className="gm-anim-bob text-primary">
                <IconSparkle className="h-10 w-10" />
              </span>
              <h2 className="gm-display text-3xl text-primary">Level Complete!</h2>
              <p className="gm-nums text-sm text-foreground/80">
                {formatScore(hud.score)} of {formatScore(hud.target)} dug up
              </p>
              <p className="text-xs text-foreground/60">Heading deeper…</p>
            </div>
          ) : null}

          {outcome === "over" ? (
            <div className="gm-anim-fade-in absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[rgba(28,16,8,0.82)] px-6 text-center">
              <h2 className="gm-display text-2xl">Time&apos;s up</h2>
              <p className="gm-nums text-sm text-foreground/75">
                {formatScore(hud.score)} of {formatScore(hud.target)}
              </p>
            </div>
          ) : null}
        </div>

        {/* Controls: hook is dropped by tapping the mine; dynamite remains a dedicated control. */}
        <div className="flex items-stretch justify-end gap-2">
          <Button
            size="lg"
            variant="accent"
            className="min-w-28"
            onPointerDown={(e) => {
              e.preventDefault()
              blast()
            }}
            disabled={hud.dynamite <= 0 || !hud.hasLoad}
            aria-label={`Throw dynamite, ${hud.dynamite} left`}
          >
            <IconBomb className="h-5 w-5" />
            <span className="gm-nums">{hud.dynamite}</span>
          </Button>
        </div>
        <p className="text-center text-[11px] text-foreground/50">
          Tap the mine or press Down / Space to drop the hook. Press Up to blow up an unwanted load.
        </p>
      </div>
    </main>
  )
}
