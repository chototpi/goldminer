"use client"

import { useEffect, useMemo, useState } from "react"
import { formatScore } from "@/lib/gm/data"
import { api } from "@/lib/api"
import { usePiAuth } from "@/contexts/pi-auth-context"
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
type BoardRow = { rank: number; username: string; score: number; level: number; runs: number }
type Winner = { rank: number; username: string; amountPi: number; score: number }
type WinnersResponse = { success: boolean; periods: Record<RankingPeriod, { periodKey: string; winners: Winner[] }> }
type BoardResponse = { success: boolean; period: RankingPeriod; leaderboard: BoardRow[] }
type RankResponse = { success: boolean; period: RankingPeriod; periodKey: string; rank: number | null; totalPlayers: number }

const PERIODS: { id: RankingPeriod; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
]
const PRIZES: Record<RankingPeriod, number[]> = {
  daily: [4, 2, 1],
  weekly: [20, 10, 5],
  monthly: [40, 20, 10],
}
const PERIOD_LABELS: Record<RankingPeriod, string> = {
  daily: "Yesterday",
  weekly: "Last week",
  monthly: "Last month",
}

function dateLabel(periodKey: string, period: RankingPeriod) {
  if (!periodKey) return ""
  if (period === "monthly") {
    const [year, month] = periodKey.split("-").map(Number)
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
  }
  const date = new Date(`${periodKey}T12:00:00`)
  return period === "daily"
    ? date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })
    : `${date.toLocaleDateString("en-US", { day: "numeric", month: "short" })} – ${new Date(date.getTime() + 6 * 86400000).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}`
}

export function StartScreen({ record, onPlay }: { record: GameRecord; onPlay: () => void }) {
  const [period, setPeriod] = useState<RankingPeriod>("daily")
  const [winners, setWinners] = useState<WinnersResponse["periods"] | null>(null)
  const [leaderboard, setLeaderboard] = useState<BoardRow[]>([])
  const [myRank, setMyRank] = useState<RankResponse | null>(null)
  const [loadingWinners, setLoadingWinners] = useState(true)
  const [loadingBoard, setLoadingBoard] = useState(true)
  const [boardError, setBoardError] = useState("")
  const [walletAddress, setWalletAddress] = useState("")
  const [claimMessage, setClaimMessage] = useState("")
  const [claiming, setClaiming] = useState(false)
  const { isAuthenticated } = usePiAuth()
  const fresh = record.games === 0

  useEffect(() => {
    let active = true
    api.get<WinnersResponse>("/api/goldminer/rewards/public-winners")
      .then(({ data }) => { if (active && data.success) setWinners(data.periods) })
      .catch((error) => console.error("[Gold Miner] Could not load public winners:", error))
      .finally(() => { if (active) setLoadingWinners(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    setLoadingBoard(true)
    setBoardError("")
    api.get<BoardResponse>(`/api/goldminer/leaderboard?period=${period}&limit=10`)
      .then(({ data }) => { if (active) setLeaderboard(data.leaderboard || []) })
      .catch((error) => {
        if (active) {
          setLeaderboard([])
          setBoardError("Leaderboard is temporarily unavailable.")
        }
        console.error("[Gold Miner] Could not load leaderboard:", error)
      })
      .finally(() => { if (active) setLoadingBoard(false) })
    if (isAuthenticated) {
      api.get<RankResponse>(`/api/goldminer/my-rank?period=${period}`)
        .then(({ data }) => { if (active) setMyRank(data) })
        .catch(() => { if (active) setMyRank(null) })
    } else {
      setMyRank(null)
    }
    return () => { active = false }
  }, [period, isAuthenticated])

  const completedPeriodKey = useMemo(() => {
    const now = new Date()
    const local = new Date(now.getTime() + 7 * 60 * 60 * 1000)
    if (period === "daily") {
      local.setUTCDate(local.getUTCDate() - 1)
      return `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}-${String(local.getUTCDate()).padStart(2, "0")}`
    }
    if (period === "monthly") {
      local.setUTCDate(1)
      local.setUTCMonth(local.getUTCMonth() - 1)
      return `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}`
    }
    const weekday = local.getUTCDay() || 7
    local.setUTCDate(local.getUTCDate() - weekday - 6)
    return `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}-${String(local.getUTCDate()).padStart(2, "0")}`
  }, [period])

  const submitClaim = async () => {
    setClaimMessage("")
    setClaiming(true)
    try {
      const { data } = await api.post("/api/goldminer/rewards/claim", {
        period,
        periodKey: completedPeriodKey,
        walletAddress: walletAddress.trim(),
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

  const rankValue = myRank?.rank ? `#${myRank.rank}` : myRank ? "—" : "—"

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
                <h2 className="gm-display text-xl">Previous Winners</h2>
              </div>
              <p className="mt-1 text-xs text-foreground/60">Final Top 3 · Prize results</p>
            </div>
            <span className="rounded-full border border-[color:var(--gm-line)] bg-secondary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground/65">Winners</span>
          </div>
          <div className="px-4 pb-3 pt-3">
            {PERIODS.map((item) => {
              const periodWinners = winners?.[item.id]
              return (
                <section key={item.id} className="py-2 first:pt-0">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                      {item.id === "daily" ? "Yesterday" : item.id === "weekly" ? "Last week" : "Last month"}
                    </h3>
                    <span className="text-[10px] text-foreground/50">
                      {periodWinners ? dateLabel(periodWinners.periodKey, item.id) : loadingWinners ? "Loading…" : "No completed period"}
                    </span>
                  </div>
                  {[1, 2, 3].map((rank) => {
                    const winner = periodWinners?.winners?.find((entry) => entry.rank === rank)
                    return (
                      <div key={rank} className="flex items-center gap-3 border-b border-[color:var(--gm-line)] py-2 last:border-0">
                        <span className={`gm-nums w-7 text-center text-sm font-bold ${rank === 1 ? "text-primary" : "text-foreground/60"}`}>#{rank}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{winner?.username || (loadingWinners ? "Loading…" : "—")}</p>
                          <p className="text-[10px] text-foreground/50">{rank === 1 ? "1st place" : rank === 2 ? "2nd place" : "3rd place"}</p>
                        </div>
                        <span className="gm-nums text-sm font-bold text-primary">{winner ? `${winner.amountPi} π` : `${PRIZES[item.id][rank - 1]} π`}</span>
                      </div>
                    )
                  })}
                </section>
              )
            })}
          </div>
          <div className="border-t-2 border-[color:var(--gm-line)] bg-secondary/70 px-4 py-2.5 text-center text-[10px] text-foreground/55">
            Final results from completed periods · Current rankings below may change
          </div>
        </Card>

        <Card className="gm-anim-fade-up gm-delay-1 !p-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 pt-4">
            <div>
              <div className="flex items-center gap-2">
                <IconTrophy className="h-5 w-5 text-primary" />
                <h2 className="gm-display text-xl">Leaderboard</h2>
              </div>
              <p className="mt-1 text-xs text-foreground/60">{periodDescription}</p>
            </div>
            <span className="rounded-full border border-[color:var(--gm-line)] bg-secondary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground/65">Live Top 10</span>
          </div>
          <div className="mx-4 mt-4 grid grid-cols-3 rounded-xl border-2 border-[color:var(--gm-line)] bg-secondary p-1">
            {PERIODS.map((item) => (
              <button key={item.id} type="button" onClick={() => setPeriod(item.id)} aria-pressed={period === item.id}
                className={`rounded-lg px-2 py-2.5 text-sm font-bold transition-all ${period === item.id ? "bg-primary text-primary-foreground shadow-[0_2px_0_var(--gm-line)]" : "text-foreground/65 hover:bg-card hover:text-foreground"}`}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="max-h-[310px] overflow-y-auto overscroll-contain px-4 py-3">
            {loadingBoard ? <p className="py-8 text-center text-sm text-foreground/55">Loading leaderboard…</p> :
              boardError ? <p className="py-8 text-center text-sm text-destructive">{boardError}</p> :
              leaderboard.length === 0 ? <p className="py-8 text-center text-sm text-foreground/55">No scores recorded for this period yet.</p> :
              <div className="space-y-2">
                {leaderboard.map((player) => (
                  <div key={`${player.rank}-${player.username}`} className="flex items-center gap-3 rounded-lg border border-[color:var(--gm-line)] bg-secondary/55 px-3 py-2.5">
                    <span className={`gm-nums w-7 text-center text-sm font-black ${player.rank <= 3 ? "text-primary" : "text-foreground/55"}`}>#{player.rank}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{player.username}</span>
                    <span className="gm-nums text-sm font-bold">{formatScore(player.score)}</span>
                  </div>
                ))}
              </div>
            }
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
          <StatTile label="Personal best level" value={record.bestLevel > 0 ? String(record.bestLevel) : "—"} icon={<IconLayers className="h-3.5 w-3.5" />} />
          <StatTile label="Personal high score" value={record.bestScore > 0 ? formatScore(record.bestScore) : "—"} icon={<IconTrophy className="h-3.5 w-3.5" />} />
          <StatTile label="Your rank" value={rankValue} icon={<IconTrophy className="h-3.5 w-3.5" />} />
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
