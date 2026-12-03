"use client"

import { useEffect, useState } from "react"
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
import { usePiAuth } from "@/contexts/pi-auth-context"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"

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
  const [claimOpen, setClaimOpen] = useState(false)
  const [eligibility, setEligibility] = useState<any>(null)
  const [eligibilityLoading, setEligibilityLoading] = useState(false)
  const { isAuthenticated } = usePiAuth()
  const fresh = record.games === 0

  useEffect(() => {
    let active = true
    setLoadingBoard(true)
    setBoardError("")
    api.get(`/api/goldminer/leaderboard?period=${period}&limit=20`)
      .then(({ data }) => { if (active) setLeaderboard(Array.isArray(data?.leaderboard) ? data.leaderboard : []) })
      .catch((error: any) => {
        if (active) {
          const detail = error?.data?.error || error?.message
          setBoardError(detail ? `Could not load rankings: ${detail}` : "Could not load rankings. Please try again.")
        }
      })
      .finally(() => { if (active) setLoadingBoard(false) })
    return () => { active = false }
  }, [period])

  useEffect(() => {
    let active = true
    setEligibility(null)
    if (!isAuthenticated) return
    setEligibilityLoading(true)
    api.get(`/api/goldminer/rewards/eligibility?period=${period}`)
      .then(({ data }) => { if (active) setEligibility(data) })
      .catch((error: any) => {
        if (active) setEligibility({ error: error?.data?.error || error?.message || "Unable to check prize eligibility" })
      })
      .finally(() => { if (active) setEligibilityLoading(false) })
    return () => { active = false }
  }, [period, isAuthenticated])

  const submitClaim = async () => {
    setClaimMessage("")
    setClaiming(true)
    try {
      const { data } = await api.post("/api/goldminer/rewards/claim", {
        period, walletAddress: walletAddress.trim(),
      })
      setClaimMessage(`Claim submitted: rank #${data.rank}, ${data.amountPi} Pi. Status: pending admin review.`)
      setEligibility({ eligible: false, alreadyClaimed: true, status: "pending" })
      setClaimOpen(false)
    } catch (error: any) {
      setClaimMessage(error?.data?.error || error?.message || "Unable to submit claim. Please check your wallet address.")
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

        {eligibilityLoading ? (
          <p className="text-center text-xs text-foreground/55">Checking prize eligibility…</p>
        ) : eligibility?.eligible ? (
          <Card className="gm-anim-fade-up gm-delay-2">
            <h2 className="gm-display text-lg">You won a {period} prize!</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Rank #{eligibility.rank} · {eligibility.amountPi} Pi · Previous completed period
            </p>
            <Button className="mt-3 w-full" onClick={() => { setClaimMessage(""); setClaimOpen(true) }}>
              Claim {eligibility.amountPi} Pi
            </Button>
          </Card>
        ) : eligibility?.alreadyClaimed ? (
          <p className="text-center text-xs text-foreground/55">Your {period} prize claim is {eligibility.status || "already submitted"}.</p>
        ) : eligibility?.error ? (
          <p className="text-center text-xs text-red-500">{eligibility.error}</p>
        ) : null}

        {claimMessage ? <p className="break-words text-center text-xs text-foreground/70">{claimMessage}</p> : null}

        <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle className="gm-display text-xl">Claim {eligibility?.amountPi || ""} Pi reward</DialogTitle>
              <DialogDescription>
                You qualified for rank #{eligibility?.rank}. Enter your Pi Mainnet wallet address. Your request will be saved as pending admin review.
              </DialogDescription>
            </DialogHeader>
            <input
              value={walletAddress}
              onChange={(event) => setWalletAddress(event.target.value.trim().toUpperCase())}
              placeholder="Pi wallet address (G...)"
              autoComplete="off"
              maxLength={56}
              className="w-full rounded-xl border-2 border-[color:var(--gm-line)] bg-secondary px-3 py-3 text-sm outline-none focus:border-primary"
            />
            <p className="text-[11px] text-foreground/55">Wallet address must contain 56 characters and start with G.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setClaimOpen(false)}>Cancel</Button>
              <Button disabled={claiming || !/^G[A-Z2-7]{55}$/.test(walletAddress.trim())} onClick={submitClaim}>
                {claiming ? "Submitting…" : "Confirm claim"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
