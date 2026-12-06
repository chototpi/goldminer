"use client"

import { useCallback, useRef, useState } from "react"
import { GmProvider, useGm } from "@/contexts/gm-context"
import { GameScreen } from "@/components/gm/game-screen"
import { OverScreen } from "@/components/gm/over-screen"
import { StartScreen } from "@/components/gm/start-screen"
import { LoadingScreen } from "@/components/gm/ui"
import { api } from "@/lib/api"
import { usePiAuth } from "@/contexts/pi-auth-context"

type Screen = "start" | "starting" | "play" | "over"

function newSeed() {
  return Math.floor(Math.random() * 1_000_000) + 1
}

function newRunId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `gm_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`
}

function GoldMiner() {
  const { ready, record, statsError, refreshStats } = useGm()
  const { accessToken } = usePiAuth()
  const [screen, setScreen] = useState<Screen>("start")
  const [level, setLevel] = useState(1)
  const [seed, setSeed] = useState(() => newSeed())
  const [carry, setCarry] = useState(0)
  const [finalScore, setFinalScore] = useState(0)
  const [finalLevel, setFinalLevel] = useState(0)
  const [beatScore, setBeatScore] = useState(false)
  const [beatLevel, setBeatLevel] = useState(false)
  const [goldMultiplier, setGoldMultiplier] = useState(1)
  const [diamondMultiplier, setDiamondMultiplier] = useState(1)
  const [bombsRemaining, setBombsRemaining] = useState(3)
  const [runId, setRunId] = useState(() => newRunId())
  const [scoreSubmitStatus, setScoreSubmitStatus] = useState<"idle" | "saving" | "saved" | "failed" | "not-submitted">("idle")
  const [playStartError, setPlayStartError] = useState("")
  const [forcePlayLimit, setForcePlayLimit] = useState(false)
  const pendingRunIdRef = useRef<string | null>(null)
  const pendingProgressRef = useRef<number | null>(null)
  const runStartedAt = useRef(Date.now())
  const scoreSubmittedRef = useRef(false)
  const bestsRef = useRef(record)
  bestsRef.current = record

  const startRun = useCallback(async () => {
    if (!accessToken) return
    const nextRunId = pendingRunIdRef.current || newRunId()
    pendingRunIdRef.current = nextRunId
    setPlayStartError("")
    setScreen("starting")
    let resumedLevel = 1
    try {
      // Ensure the last cleared level is committed before the server chooses the next start level.
      if (pendingProgressRef.current !== null) {
        const levelToSave = pendingProgressRef.current
        await api.post("/api/goldminer/plays/progress/complete", { completedLevel: levelToSave })
        if (pendingProgressRef.current === levelToSave) pendingProgressRef.current = null
      }
      const { data: playData } = await api.post<{ success: boolean; currentLevel?: number }>(
        "/api/goldminer/plays/start", { accessToken, runId: nextRunId }
      )
      resumedLevel = Math.max(1, Math.min(1000, Number(playData?.currentLevel || 1)))
      pendingRunIdRef.current = null
      setForcePlayLimit(false)
    } catch (error) {
      const apiError = error as { status?: number; data?: { code?: string; error?: string } }
      if (apiError.data?.code === "NO_PLAYS_REMAINING") {
        pendingRunIdRef.current = null
        setForcePlayLimit(true)
        setScreen("start")
        return
      }
      console.error("[Gold Miner] Could not reserve a play:", error)
      setPlayStartError(apiError.data?.error || (error instanceof Error ? error.message : "Could not reserve a play. Please try again."))
      setScreen("start")
      return
    }
    setLevel(resumedLevel)
    setCarry(0)
    setGoldMultiplier(1)
    setDiamondMultiplier(1)
    setBombsRemaining(3)
    setSeed(newSeed())
    setRunId(nextRunId)
    runStartedAt.current = Date.now()
    scoreSubmittedRef.current = false
    setScoreSubmitStatus("idle")
    setScreen("play")
  }, [accessToken])

  const handleCleared = useCallback((levelScore: number) => {
    // Persist the cleared level; a new run waits for this write to finish.
    pendingProgressRef.current = level
    void api.post("/api/goldminer/plays/progress/complete", { completedLevel: level })
      .then(() => {
        if (pendingProgressRef.current === level) pendingProgressRef.current = null
      })
      .catch((error) => {
        // Keep the level pending so the next start attempt retries the save first.
        console.error("[Gold Miner] Could not save level progress; it will be retried before the next run:", error)
      })
    setCarry((prev) => prev + levelScore)
    // x2 is level-scoped: the next level starts at the normal multiplier.
    setGoldMultiplier(1)
    setDiamondMultiplier(1)
    setLevel((prev) => prev + 1)
    setSeed(newSeed())
  }, [level])

  const handleFailed = useCallback(
    (_levelScore: number, completedLevel = Math.max(0, level - 1)) => {
      if (scoreSubmittedRef.current) return
      scoreSubmittedRef.current = true

      // Only scores banked from fully cleared levels count toward the leaderboard.
      // The current failed/unfinished level is deliberately excluded.
      const total = carry
      const before = bestsRef.current
      setBeatScore(total > before.bestScore)
      setBeatLevel(completedLevel > before.bestLevel)
      setFinalScore(total)
      setFinalLevel(completedLevel)
      setScreen("over")

      // Do not send an empty run to the leaderboard when no level was cleared.
      if (completedLevel <= 0 || total <= 0) {
        setScoreSubmitStatus("not-submitted")
        return
      }

      setScoreSubmitStatus("saving")

      void api.post<{ success: boolean; recorded?: boolean; error?: string }>("/api/goldminer/scores", {
        runId,
        score: total,
        level: completedLevel,
        durationSeconds: Math.min(86400, Math.max(1, Math.round((Date.now() - runStartedAt.current) / 1000))),
      }).then(async ({ data }) => {
        if (!data?.success || !data.recorded) throw new Error(data?.error || "Score was not recorded")
        setScoreSubmitStatus("saved")
        // The database is the source of truth for personal bests and lifetime stats.
        await refreshStats()
      }).catch((error) => {
        console.error("[Gold Miner] Score submission failed:", error)
        setScoreSubmitStatus("failed")
      })
    },
    [carry, level, runId, refreshStats],
  )

  const handleQuit = useCallback(() => {
    // Exiting mid-level banks only the carry from fully completed levels.
    handleFailed(0, Math.max(0, level - 1))
  }, [handleFailed, level])

  if (!ready) return <LoadingScreen message="Opening the mine…" />

  return (
    <>
      {screen === "start" ? <StartScreen record={record} statsError={statsError} onPlay={startRun} playError={playStartError} forcePlayLimit={forcePlayLimit} /> : null}
      {screen === "starting" ? <LoadingScreen message="Preparing your mine…" /> : null}
      {screen === "play" ? (
        <GameScreen
          key={`${level}-${seed}`}
          level={level}
          carryScore={carry}
          seed={seed}
          onCleared={handleCleared}
          onFailed={handleFailed}
          onQuit={handleQuit}
          goldMultiplier={goldMultiplier}
          onActivateGoldX2={() => setGoldMultiplier(2)}
          diamondMultiplier={diamondMultiplier}
          onActivateDiamondX2={() => setDiamondMultiplier(2)}
          bombsRemaining={bombsRemaining}
          onActivateBomb={() => setBombsRemaining((count) => count + 1)}
          onUseBomb={() => setBombsRemaining((count) => Math.max(0, count - 1))}
        />
      ) : null}
      {screen === "over" ? (
        <OverScreen
          level={finalLevel}
          score={finalScore}
          record={record}
          newBestScore={beatScore}
          newBestLevel={beatLevel}
          onPlayAgain={startRun}
          onHome={() => setScreen("start")}
          submissionStatus={scoreSubmitStatus}
        />
      ) : null}
    </>
  )
}

export function GmApp() {
  return (
    <GmProvider>
      <GoldMiner />
    </GmProvider>
  )
}
