"use client"

import { useEffect, useMemo, useState } from "react"
import { api } from "@/lib/api"
import { formatScore } from "@/lib/gm/data"
import {
  Button,
  Card,
  GoldMinerLogo,
  IconLayers,
  IconPlay,
  IconTrophy,
  StatTile,
} from "@/components/gm/ui"
import type { GameRecord } from "@/lib/gm/data"

type RankingPeriod = "daily" | "weekly" | "monthly"

const PERIODS: { id: RankingPeriod; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
]

export function StartScreen({ record, onPlay }: { record: GameRecord; onPlay: () => void }) {
  const [period, setPeriod] = useState<RankingPeriod>("daily")
  const [leaderboard, setLeaderboard] = useState<any[]>([])
  const [loadingBoard, setLoadingBoard] = useState(false)
  const [boardError, setBoardError] = useState("")
  const [walletAddress, setWalletAddress] = useState("")
  const [claimMessage, setClaimMessage] = useState("")
  const [claiming, setClaiming] = useState(false)
  const fresh = record.games === 0

  useEffect(() => {
    let active = true
    setLoadingBoard(true)
    setBoardError("")
    api.get(`/api/goldminer/leaderboard?period=${period}&limit=20`)
      .then(({ data }) => { if (active) setLeaderboard(data.leaderboard || []) })
      .catch(() => { if (active) setBoardError("Could not load rankings. Please try again.") })
      .finally(() => { if (active) setLoadingBoard(false) })
    return () => { active = false }
  }, [period])

  const completedPeriodKey = useMemo(() => {
    const now = new Date()
    const local = new Date(now.getTime() + 7 * 60 * 60 * 1000)
    if (period === "daily") {
      local.setUTCDate(local.getUTCDate() - 1)
      return `${local.getUTCFullYear()}-${String(local.getUTCMonth()+1).padStart(2,"0")}-${String(local.getUTCDate()).padStart(2,"0")}`
    }
    if (period === "monthly") {
      local.setUTCDate(1)
      local.setUTCMonth(local.getUTCMonth() - 1)
      return `${local.getUTCFullYear()}-${String(local.getUTCMonth()+1).padStart(2,"0")}`
    }
    const weekday = local.getUTCDay() || 7
    local.setUTCDate(local.getUTCDate() - weekday - 6)
    return `${local.getUTCFullYear()}-${String(local.getUTCMonth()+1).padStart(2,"0")}-${String(local.getUTCDate()).padStart(2,"0")}`
  }, [period])

  const submitClaim = async () => {
    setClaimMessage("")
    setClaiming(true)
    try {
      const { data } = await api.post("/api/goldminer/rewards/claim", {
        period, periodKey: completedPeriodKey, walletAddress: walletAddress.trim(),
      })
      setClaimMessage(`Claim submitted: rank #${data.rank}, ${data.amountPi} Pi. Status: pending admin review.`)
    } catch (error: any) {
      setClaimMessage(error?.data?.error || "Unable to submit claim. Please check your wallet address.")
    } finally {
      setClaiming(false)
    }
  }

  const periodDescription = {
    daily: "Scores recorded today",
    weekly: "Scores recorded this week",
    monthly: "Scores recorded this month",
  }[period]

  return (
    <main className="gm-app-bg gm-safe-top gm-safe-bottom min-h-[100dvh]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-7">
        <header className="gm-anim-fade-up flex flex-col items-center gap-2 text-center">
          <GoldMinerLogo className="gm-anim-bob h-[4.5rem] w-[4.5rem]" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-primary">Classic arcade</p>
            <h1 className="gm-display text-4xl leading-tight">Gold Miner</h1>
          </div>
        </header>

        <Button size="lg" className="gm-anim-fade-up gm-delay-1 w-full text-lg" onClick={onPlay}>
          <IconPlay className="h-5 w-5" />
          {fresh ? "Play" : "Play again"}
        </Button>

        <Card className="gm-anim-fade-up gm-delay-1 !p-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 pt-4">
            <div>
              <div className="flex items-center gap-2">
                <IconTrophy className="h-5 w-5 text-primary" />
                <h2 className="gm-display text-xl">Leaderboard</h2>
              </div>
              <p className="mt-1 text-xs text-foreground/60">{periodDescription}</p>
            </div>
            <span className="rounded-full border border-[color:var(--gm-line)] bg-secondary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground/65">
              Top players
            </span>
          </div>

          <div className="mx-4 mt-4 grid grid-cols-3 rounded-xl border-2 border-[color:var(--gm-line)] bg-secondary p-1">
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                aria-pressed={period === item.id}
                className={`rounded-lg px-2 py-2.5 text-sm font-bold transition-all ${
                  period === item.id
                    ? "bg-primary text-primary-foreground shadow-[0_2px_0_var(--gm-line)]"
                    : "text-foreground/65 hover:bg-card hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="px-4 py-4">
            {loadingBoard ? <p className="py-6 text-center text-sm text-foreground/60">Loading rankings…</p> : null}
            {boardError ? <p className="py-6 text-center text-sm text-red-500">{boardError}</p> : null}
            {!loadingBoard && !boardError && leaderboard.length === 0 ? (
              <div className="flex flex-col items-center py-7 text-center">
                <IconTrophy className="mb-2 h-8 w-8 text-primary" />
                <h3 className="gm-display text-lg">The mine is waiting for its champions</h3>
                <p className="mt-1 text-sm text-foreground/60">No scores have been submitted for this period yet.</p>
              </div>
            ) : null}
            {leaderboard.map((player) => (
              <div key={`${player.rank}-${player.username}`} className="flex items-center gap-3 border-b border-[color:var(--gm-line)] py-2.5 last:border-0">
                <span className="gm-nums w-7 text-center text-sm font-bold text-primary">#{player.rank}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{player.username}</p>
                  <p className="text-[11px] text-foreground/55">Level {player.level} · {player.runs} runs</p>
                </div>
                <span className="gm-nums text-sm font-bold">{formatScore(player.score)}</span>
              </div>
            ))}
          </div>
          <div className="border-t-2 border-[color:var(--gm-line)] bg-secondary/70 px-4 py-3 text-center text-[11px] text-foreground/55">
            Play a round and set a new high score!
          </div>
        </Card>

        <Card className="gm-anim-fade-up gm-delay-2">
          <h2 className="gm-display text-lg">Claim a completed-period prize</h2>
          <p className="mt-1 text-xs leading-relaxed text-foreground/60">
            Only the final Top 3 for the previous {period} period can claim. Rewards are submitted for admin review.
          </p>
          <input
            value={walletAddress}
            onChange={(event) => setWalletAddress(event.target.value.toUpperCase())}
            placeholder="Pi wallet address (G...)"
            autoComplete="off"
            className="mt-3 w-full rounded-xl border-2 border-[color:var(--gm-line)] bg-secondary px-3 py-3 text-sm outline-none focus:border-primary"
          />
          <Button className="mt-2 w-full" disabled={claiming || walletAddress.trim().length !== 56} onClick={submitClaim}>
            {claiming ? "Submitting…" : "Submit reward claim"}
          </Button>
          {claimMessage ? <p className="mt-2 break-words text-xs text-foreground/70">{claimMessage}</p> : null}
        </Card>

        <div className="gm-anim-fade-up gm-delay-2 flex gap-2">
          <StatTile
            label="Personal best level"
            value={record.bestLevel > 0 ? String(record.bestLevel) : "—"}
            icon={<IconLayers className="h-3.5 w-3.5" />}
          />
          <StatTile
            label="Personal high score"
            value={record.bestScore > 0 ? formatScore(record.bestScore) : "—"}
            icon={<IconTrophy className="h-3.5 w-3.5" />}
          />
        </div>

        {record.games > 0 ? (
          <p className="gm-nums text-center text-xs text-foreground/55">
            {record.games} {record.games === 1 ? "run" : "runs"} played · {formatScore(record.lifetime)} total treasure collected
          </p>
        ) : null}
      </div>
    </main>
  )
}
