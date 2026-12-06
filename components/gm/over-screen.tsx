"use client"

import { formatScore, type GameRecord } from "@/lib/gm/data"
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
  onPlayAgain,
  onHome,
  submissionStatus = "idle",
  playMode = "ranked",
}: {
  level: number
  score: number
  record: GameRecord
  newBestScore: boolean
  newBestLevel: boolean
  onPlayAgain: () => void
  onHome: () => void
  submissionStatus?: "idle" | "saving" | "saved" | "failed" | "not-submitted"
  playMode?: "ranked" | "casual"
}) {
  return (
    <main className="gm-app-bg gm-safe-top gm-safe-bottom min-h-[100dvh]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-10">
        <header className="gm-anim-fade-up flex flex-col items-center gap-3 text-center">
          <GoldMinerLogo className="h-16 w-16" />
          <h1 className="gm-display text-3xl">Mine closed</h1>
          {playMode === "casual" ? <p className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground/70">CASUAL · NOT RANKED</p> : null}
          <p className="max-w-xs text-pretty text-sm text-foreground/75">
            {level > 0 ? `Your run has ended after completing Level ${level}.` : "Your run ended before completing the first level."} The lift is back at the surface — try a fresh shaft.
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
            <p className="gm-nums mt-1 text-sm text-foreground/70">Levels completed: {level}</p>
          </div>
        </Card>

        <p className="text-center text-xs font-semibold" aria-live="polite">
          {playMode === "casual" ? "Casual run · Your score was not saved and does not affect the leaderboard." : null}
          {playMode === "ranked" && submissionStatus === "saving" ? "Saving your score to the leaderboard…" : null}
          {playMode === "ranked" && submissionStatus === "saved" ? "Your Gold from completed levels was saved to the leaderboard." : null}
          {playMode === "ranked" && submissionStatus === "not-submitted" ? "No levels were completed, so no Gold was submitted to the leaderboard." : null}
          {playMode === "ranked" && submissionStatus === "failed" ? "Your score could not be submitted. Please check your connection and contact support before leaving this screen." : null}
        </p>

        <div className="gm-anim-fade-up gm-delay-1 flex gap-2">
          {playMode === "ranked" ? <>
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
          </> : null}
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
