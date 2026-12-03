"use client"

import { useState } from "react"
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
  { id: "daily", label: "Ngày" },
  { id: "weekly", label: "Tuần" },
  { id: "monthly", label: "Tháng" },
]

export function StartScreen({ record, onPlay }: { record: GameRecord; onPlay: () => void }) {
  const [period, setPeriod] = useState<RankingPeriod>("daily")
  const fresh = record.games === 0

  const periodDescription = {
    daily: "Thành tích được tính trong ngày hôm nay",
    weekly: "Thành tích được tính trong tuần này",
    monthly: "Thành tích được tính trong tháng này",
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

          <div className="flex flex-col items-center px-5 py-8 text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[color:var(--gm-line)] bg-secondary text-primary">
              <IconTrophy className="h-8 w-8" />
            </div>
            <h3 className="gm-display text-lg">The mine is waiting for its champions</h3>
            <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-foreground/65">
              Rankings will appear here once player scores are connected to the leaderboard.
            </p>
            <span className="mt-4 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-semibold text-foreground/60">
              {period === "daily" ? "Daily rankings" : period === "weekly" ? "Weekly rankings" : "Monthly rankings"}
            </span>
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
