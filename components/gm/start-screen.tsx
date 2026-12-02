"use client"

import { ITEM_SPEC, formatScore } from "@/lib/gm/data"
import {
  Button,
  Card,
  GoldMinerLogo,
  IconArrowDown,
  IconBomb,
  IconLayers,
  IconPlay,
  IconSparkle,
  IconTrophy,
  Pill,
  StatTile,
} from "@/components/gm/ui"
import type { GameRecord } from "@/lib/gm/data"

const GUIDE: { name: string; note: string; tone: "gold" | "accent" | "muted" | "bad" }[] = [
  { name: "Gold nuggets", note: "Bigger nugget, bigger score — but a much slower haul.", tone: "gold" },
  { name: "Diamonds", note: `${ITEM_SPEC.diamond.points} points and they fly up fast.`, tone: "accent" },
  { name: "Rocks", note: "Almost worthless and heavy. Blow them up.", tone: "muted" },
  { name: "Lucky bag", note: "A bonus, a fast-pull charge… or just a carrot.", tone: "gold" },
  { name: "Wild boar", note: "Trots around. Worth a lot when it carries a gem.", tone: "accent" },
  { name: "Dynamite barrel", note: "Touch it and everything nearby is gone.", tone: "bad" },
]

export function StartScreen({ record, onPlay }: { record: GameRecord; onPlay: () => void }) {
  const fresh = record.games === 0
  return (
    <main className="gm-app-bg gm-safe-top gm-safe-bottom min-h-[100dvh]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8 pt-8">
        <header className="gm-anim-fade-up flex flex-col items-center gap-3 text-center">
          <GoldMinerLogo className="gm-anim-bob h-20 w-20" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Arcade mining</p>
            <h1 className="gm-display text-4xl leading-tight">Gold Miner</h1>
          </div>
          <p className="max-w-xs text-pretty text-sm leading-relaxed text-foreground/75">
            Swing the claw, time your drop and haul up enough treasure to beat every level&apos;s target before the
            clock runs out.
          </p>
        </header>

        <Button size="lg" className="gm-anim-fade-up gm-delay-1 w-full text-lg" onClick={onPlay}>
          <IconPlay className="h-5 w-5" />
          {fresh ? "Play" : "Play again"}
        </Button>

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

        <Card className="gm-anim-fade-up gm-delay-2">
          <h2 className="gm-display text-lg">How to dig</h2>
          <ul className="mt-2 flex flex-col gap-2.5 text-sm text-foreground/80">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 text-primary">
                <IconArrowDown className="h-5 w-5" />
              </span>
              <span>
                <strong className="font-bold text-foreground">Drop the hook</strong> — tap the mine, or press the Down
                arrow or Space.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 text-accent">
                <IconBomb className="h-5 w-5" />
              </span>
              <span>
                <strong className="font-bold text-foreground">Throw dynamite</strong> — press the Up arrow to destroy a
                heavy load you regret. Charges are limited each level.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 text-primary">
                <IconSparkle className="h-5 w-5" />
              </span>
              <span>
                <strong className="font-bold text-foreground">Beat the target</strong> — hit it before time runs out and
                you drop into a deeper, tougher mine.
              </span>
            </li>
          </ul>
        </Card>

        <Card className="gm-anim-fade-up gm-delay-2">
          <h2 className="gm-display text-lg">What&apos;s down there</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {GUIDE.map((row) => (
              <li key={row.name} className="flex items-start gap-2">
                <Pill tone={row.tone} className="mt-0.5 shrink-0">
                  {row.name}
                </Pill>
                <span className="text-sm leading-snug text-foreground/75">{row.note}</span>
              </li>
            ))}
          </ul>
        </Card>

        {record.games > 0 ? (
          <p className="gm-nums text-center text-xs text-foreground/55">
            {record.games} {record.games === 1 ? "run" : "runs"} dug · {formatScore(record.lifetime)} treasure lifted in
            total
          </p>
        ) : null}
      </div>
    </main>
  )
}
