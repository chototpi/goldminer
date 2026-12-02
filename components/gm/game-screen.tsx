"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FIELD_H, FIELD_W, formatScore, formatTime } from "@/lib/gm/data"
import { createGame, dropHook, step, throwDynamite, type GameState } from "@/lib/gm/engine"
import { render } from "@/lib/gm/render"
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
}: {
  level: number
  carryScore: number
  seed: number
  onCleared: (levelScore: number) => void
  onFailed: (levelScore: number) => void
  onQuit: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<GameState>(createGame(level, seed))
  const [hud, setHud] = useState<Snapshot>(() => snapshotOf(gameRef.current))
  const [paused, setPaused] = useState(false)
  const [outcome, setOutcome] = useState<"none" | "cleared" | "over">("none")
  const pausedRef = useRef(false)
  const doneRef = useRef(false)
  const clearedRef = useRef(onCleared)
  const failedRef = useRef(onFailed)

  clearedRef.current = onCleared
  failedRef.current = onFailed
  pausedRef.current = paused || outcome !== "none"

  // fresh level whenever the level or seed changes
  useEffect(() => {
    gameRef.current = createGame(level, seed)
    doneRef.current = false
    setOutcome("none")
    setPaused(false)
    setHud(snapshotOf(gameRef.current))
  }, [level, seed])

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
    throwDynamite(gameRef.current)
  }, [])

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

        {/* Controls */}
        <div className="flex items-stretch gap-2">
          <Button
            size="lg"
            className="flex-1"
            onPointerDown={(e) => {
              e.preventDefault()
              drop()
            }}
            disabled={!hud.canDrop}
          >
            <IconArrowDown className="h-5 w-5" />
            Drop hook
          </Button>
          <Button
            size="lg"
            variant="accent"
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
          Tap the mine or press Down / Space to drop. Press Up to blow up an unwanted load.
        </p>
      </div>
    </main>
  )
}
