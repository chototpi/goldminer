"use client"

import { formatScore, planFor, type GameRecord } from "@/lib/gm/data"
import {
  Button,
  Card,
  GoldMinerLogo,
  IconLayers,
  IconRefresh,
  IconTrophy,
  Pill,
  StatTile,
} from "@/components/gm/ui"

export function OverScreen({
  level,
  score,
  record,
  newBestScore,
  newBestLevel,
  scoreSaveStatus,
  scoreSaveError,
  onPlayAgain,
  onHome,
}: {
  level: number
  score: number
  record: GameRecord
  newBestScore: boolean
  newBestLevel: boolean
  scoreSaveStatus: "idle" | "saving" | "saved" | "failed"
  scoreSaveError: string
  onPlayAgain: () => void
  onHome: () => void
}) {
  const plan = planFor(level)
  return (
    <main className="gm-app-bg gm-safe-top gm-safe-bottom min-h-[100dvh]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-10">
        <header className="gm-anim-fade-up flex flex-col items-center gap-3 text-center">
          <GoldMinerLogo className="h-16 w-16" />
          <h1 className="gm-display text-3xl">Mine closed</h1>
          <p className="max-w-xs text-pretty text-sm text-foreground/75">
            You came up short of level {level}&apos;s target of {formatScore(plan.target)}. The lift is back at the
            surface — try a fresh shaft.
          </p>
          {newBestScore || newBestLevel ? (
            <Pill tone="gold" className="gm-anim-pop px-3 py-1.5 text-sm">
              {newBestScore && newBestLevel
                ? "New personal best!"
                : newBestScore
                  ? "New high score!"
                  : "Deepest level yet!"}
            </Pill>
          ) : null}
        </header>

        <Card className="gm-anim-fade-up gm-delay-1">
          <div className="flex flex-col items-center gap-1 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground/60">Total score</p>
            <p className="gm-display gm-nums text-5xl leading-none text-primary">{formatScore(score)}</p>
            <p className="gm-nums mt-1 text-sm text-foreground/70">Level reached: {level}</p>
          </div>
        </Card>

        <div className="rounded-xl border border-[color:var(--gm-line)] bg-secondary px-3 py-2 text-center text-xs">
          {scoreSaveStatus === "saving" ? <span className="text-foreground/65">Saving score to leaderboard…</span> : null}
          {scoreSaveStatus === "saved" ? <span className="text-emerald-600">Score saved to leaderboard.</span> : null}
          {scoreSaveStatus === "failed" ? <span className="text-red-500">Score was not saved: {scoreSaveError}</span> : null}
          {scoreSaveStatus === "idle" ? <span className="text-foreground/55">Score submission not started.</span> : null}
        </div>

        <div className="gm-anim-fade-up gm-delay-1 flex gap-2">
          <StatTile
            label="Best level"
            value={record.bestLevel > 0 ? String(record.bestLevel) : "—"}
            icon={<IconLayers className="h-3.5 w-3.5" />}
          />
          <StatTile
            label="High score"
            value={record.bestScore > 0 ? formatScore(record.bestScore) : "—"}
            icon={<IconTrophy className="h-3.5 w-3.5" />}
          />
        </div>

        <div className="gm-anim-fade-up gm-delay-2 flex flex-col gap-2">
          <Button size="lg" onClick={onPlayAgain}>
            <IconRefresh className="h-5 w-5" />
            Play again
          </Button>
          <Button variant="outline" onClick={onHome}>
            Back to the surface
          </Button>
        </div>

        <p className="text-center text-xs leading-relaxed text-foreground/55">
          Tip: leave the rocks alone unless you have dynamite to spare — the diamonds and lucky bags pay for the whole
          level.
        </p>
      </div>
    </main>
  )
}
