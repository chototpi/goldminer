"use client"

import { useCallback, useRef, useState } from "react"
import { GmProvider, useGm } from "@/contexts/gm-context"
import { GameScreen } from "@/components/gm/game-screen"
import { OverScreen } from "@/components/gm/over-screen"
import { StartScreen } from "@/components/gm/start-screen"
import { LoadingScreen, StorageNotice } from "@/components/gm/ui"

type Screen = "start" | "play" | "over"

function newSeed() {
  return Math.floor(Math.random() * 1_000_000) + 1
}

function GoldMiner() {
  const { ready, storageTrouble, record, submitRun } = useGm()
  const [screen, setScreen] = useState<Screen>("start")
  const [level, setLevel] = useState(1)
  const [seed, setSeed] = useState(() => newSeed())
  const [carry, setCarry] = useState(0)
  const [finalScore, setFinalScore] = useState(0)
  const [scoreSaveStatus, setScoreSaveStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle")
  const [scoreSaveError, setScoreSaveError] = useState("")
  const [beatScore, setBeatScore] = useState(false)
  const [beatLevel, setBeatLevel] = useState(false)
  const [goldMultiplier, setGoldMultiplier] = useState(1)
  const [bombsRemaining, setBombsRemaining] = useState(3)
  const runStartedAt = useRef(0)
  const runIdRef = useRef("")
  const bestsRef = useRef(record)
  bestsRef.current = record

  const startRun = useCallback(() => {
    setLevel(1)
    setCarry(0)
    setGoldMultiplier(1)
    setBombsRemaining(3)
    setSeed(newSeed())
    runStartedAt.current = Date.now()
    setScoreSaveStatus("idle")
    setScoreSaveError("")
    runIdRef.current = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `gm_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
    setScreen("play")
  }, [])

  const handleCleared = useCallback((levelScore: number) => {
    setCarry((prev) => prev + levelScore)
    // x2 is level-scoped: the next level starts at the normal multiplier.
    setGoldMultiplier(1)
    setLevel((prev) => prev + 1)
    setSeed(newSeed())
  }, [])

  const handleFailed = useCallback(
    (levelScore: number) => {
      const total = carry + levelScore
      const before = bestsRef.current
      setBeatScore(total > before.bestScore)
      setBeatLevel(level > before.bestLevel)
      setFinalScore(total)
      setScoreSaveStatus("saving")
      void submitRun(level, total, runIdRef.current || `gm_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`,
        Math.max(1, Math.floor((Date.now() - (runStartedAt.current || Date.now())) / 1000)))
        .then(() => setScoreSaveStatus("saved"))
        .catch((error: any) => {
          console.error("[Gold Miner] This run was not saved to the leaderboard:", error)
          setScoreSaveError(error?.data?.error || error?.message || "Could not save this run.")
          setScoreSaveStatus("failed")
        })
      setScreen("over")
    },
    [carry, level, submitRun],
  )

  const handleQuit = useCallback(() => {
    handleFailed(0)
  }, [handleFailed])

  if (!ready) return <LoadingScreen message="Opening the mine…" />

  return (
    <>
      {screen === "start" ? <StartScreen record={record} onPlay={startRun} /> : null}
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
          level={level}
          score={finalScore}
          record={record}
          newBestScore={beatScore}
          newBestLevel={beatLevel}
          scoreSaveStatus={scoreSaveStatus}
          scoreSaveError={scoreSaveError}
          onPlayAgain={startRun}
          onHome={() => setScreen("start")}
        />
      ) : null}
      <StorageNotice show={storageTrouble} />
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
