"use client"

import { useEffect, useState } from "react"
import { GOLD_MINER_API_CONFIG } from "@/lib/system-config"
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

interface RankingEntry { rank: number; username: string; score: number }

export function StartScreen({ record, onPlay }: { record: GameRecord; onPlay: () => void }) {
  const [period, setPeriod] = useState<RankingPeriod>("daily")
  const [rankings, setRankings] = useState<RankingEntry[]>([])
  const [loadingRankings, setLoadingRankings] = useState(true)
  const [leaderboardError, setLeaderboardError] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const fresh = record.games === 0

  const periodDescription = {
    daily: "Scores earned today (UTC+7)",
    weekly: "Scores earned this week (Monday–Sunday, UTC+7)",
    monthly: "Scores earned this month (UTC+7)",
  }[period]

  useEffect(() => {
    let active = true
    setLoadingRankings(true)
    setLeaderboardError(false)
    fetch(`${GOLD_MINER_API_CONFIG.BASE_URL}/leaderboard?period=${period}&limit=20`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Leaderboard request failed")
        return response.json()
      })
      .then((data) => {
        if (active) setRankings(Array.isArray(data.rankings) ? data.rankings : [])
      })
      .catch(() => {
        if (active) setLeaderboardError(true)
      })
      .finally(() => {
        if (active) setLoadingRankings(false)
      })
    return () => { active = false }
  }, [period, refreshKey])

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
            {loadingRankings ? (
              <p className="py-8 text-center text-sm text-foreground/60">Loading leaderboard…</p>
            ) : leaderboardError ? (
              <div className="py-8 text-center">
                <p className="text-sm text-foreground/65">Leaderboard is temporarily unavailable.</p>
                <button type="button" className="mt-2 text-xs font-bold text-primary underline" onClick={() => setRefreshKey((value) => value + 1)}>Try again</button>
              </div>
            ) : rankings.length === 0 ? (
              <div className="flex flex-col items-center px-1 py-7 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[color:var(--gm-line)] bg-secondary text-primary">
                  <IconTrophy className="h-7 w-7" />
                </div>
                <h3 className="gm-display text-lg">The mine is waiting for its champions</h3>
                <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-foreground/65">No scores have been recorded for this period yet. Be the first miner on the board!</p>
              </div>
            ) : (
              <ol className="flex flex-col gap-2">
                {rankings.map((entry) => (
                  <li key={entry.rank} className="flex items-center gap-3 rounded-xl border border-[color:var(--gm-line)] bg-secondary/70 px-3 py-2.5">
                    <span className="gm-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-sm font-black">{entry.rank}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{entry.username}</span>
                    <span className="gm-nums text-sm font-black text-primary">{formatScore(entry.score)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="border-t-2 border-[color:var(--gm-line)] bg-secondary/70 px-4 py-3 text-center text-[11px] text-foreground/55">
            Play a round and set a new high score!
          </div>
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
