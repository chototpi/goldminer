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
  const [bombsRemaining, setBombsRemaining] = useState(3)
  const [runId, setRunId] = useState(() => newRunId())
  const [scoreSubmitStatus, setScoreSubmitStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle")
  const [playStartError, setPlayStartError] = useState("")
  const [forcePlayLimit, setForcePlayLimit] = useState(false)
  const pendingRunIdRef = useRef<string | null>(null)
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
    try {
      await api.post("/api/goldminer/plays/start", { accessToken, runId: nextRunId })
      pendingRunIdRef.current = null
      setForcePlayLimit(false)
    } catch (error) {
      const apiError = error as { status?: number; data?: { code?: string; error?: string } }
      if (apiError.status === 409 || apiError.data?.code === "NO_PLAYS_REMAINING") {
        pendingRunIdRef.current = null
        setForcePlayLimit(true)
        setScreen("start")
        return
      }
      console.error("[Gold Miner] Could not reserve a play:", error)
      setPlayStartError(apiError.data?.error || "Could not reserve a play. Please try again.")
      setScreen("start")
      return
    }
    setLevel(1)
    setCarry(0)
    setGoldMultiplier(1)
    setBombsRemaining(3)
    setSeed(newSeed())
    setRunId(nextRunId)
    runStartedAt.current = Date.now()
    scoreSubmittedRef.current = false
    setScoreSubmitStatus("idle")
    setScreen("play")
  }, [accessToken])

  const handleCleared = useCallback((levelScore: number) => {
    setCarry((prev) => prev + levelScore)
    // x2 is level-scoped: the next level starts at the normal multiplier.
    setGoldMultiplier(1)
    setLevel((prev) => prev + 1)
    setSeed(newSeed())
  }, [])

  const handleFailed = useCallback(
    (levelScore: number, completedLevel = level) => {
      if (scoreSubmittedRef.current) return
      scoreSubmittedRef.current = true
      const total = carry + levelScore
      const before = bestsRef.current
      setBeatScore(total > before.bestScore)
      setBeatLevel(completedLevel > before.bestLevel)
      setFinalScore(total)
      setFinalLevel(completedLevel)
      setScreen("over")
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
