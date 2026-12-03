"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { GOLD_MINER_API_CONFIG } from "@/lib/system-config"
import { EMPTY_RECORD, recordToBlob, sanitizeRecord, type GameRecord } from "@/lib/gm/data"
import { KEY_RECORD, KeyWriter, makeMemStore, storeOf, type StoreApi } from "@/lib/gm/store"

interface GmValue {
  ready: boolean
  storageTrouble: boolean
  record: GameRecord
  submitRun: (level: number, score: number) => Promise<boolean>
  submissionStatus: "pending" | "saved" | "failed" | null
}

const GmContext = createContext<GmValue | undefined>(undefined)

export function GmProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, sdk, accessToken } = usePiAuth()
  const [ready, setReady] = useState(false)
  const [storageTrouble, setStorageTrouble] = useState(false)
  const [record, setRecord] = useState<GameRecord>(EMPTY_RECORD)
  const [submissionStatus, setSubmissionStatus] = useState<"pending" | "saved" | "failed" | null>(null)
  const recordRef = useRef<GameRecord>(EMPTY_RECORD)

  const store: StoreApi = useMemo(() => (sdk ? storeOf(sdk) : makeMemStore()), [sdk])

  const troubled = useCallback(() => {
    setStorageTrouble(true)
    window.setTimeout(() => setStorageTrouble(false), 5000)
  }, [])

  const writer = useMemo(() => new KeyWriter(store, KEY_RECORD, 900, troubled), [store, troubled])

  useEffect(() => {
    if (!isAuthenticated) return
    let alive = true
    ;(async () => {
      try {
        const saved = await store.get(KEY_RECORD)
        if (alive && saved) {
          const clean = sanitizeRecord(saved.blob ?? saved)
          recordRef.current = clean
          setRecord(clean)
        }
      } catch {
        // a fresh player simply starts with empty personal bests
      } finally {
        if (alive) setReady(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [isAuthenticated, store])

  useEffect(() => {
    const flush = () => writer.flushNow()
    window.addEventListener("pagehide", flush)
    document.addEventListener("visibilitychange", flush)
    return () => {
      window.removeEventListener("pagehide", flush)
      document.removeEventListener("visibilitychange", flush)
    }
  }, [writer])

  const submitRun = useCallback(
    async (level: number, score: number) => {
      const prev = recordRef.current
      const next: GameRecord = {
        bestLevel: Math.max(prev.bestLevel, Math.max(0, Math.floor(level))),
        bestScore: Math.max(prev.bestScore, Math.max(0, Math.round(score))),
        games: Math.min(99999999, prev.games + 1),
        lifetime: Math.min(999999999, prev.lifetime + Math.max(0, Math.round(score))),
      }
      recordRef.current = next
      setRecord(next)
      writer.now(recordToBlob(next))

      setSubmissionStatus("pending")
      if (!accessToken) {
        setSubmissionStatus("failed")
        return false
      }
      try {
        const response = await fetch(`${GOLD_MINER_API_CONFIG.BASE_URL}/scores`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            runId: crypto.randomUUID(),
            score: Math.max(0, Math.round(score)),
            level: Math.max(1, Math.floor(level)),
          }),
        })
        const saved = response.ok
        setSubmissionStatus(saved ? "saved" : "failed")
        return saved
      } catch (error) {
        console.error("[Gold Miner] Could not submit leaderboard score:", error)
        setSubmissionStatus("failed")
        return false
      }
    },
    [writer, accessToken],
  )

  const value: GmValue = { ready, storageTrouble, record, submitRun, submissionStatus }
  return <GmContext.Provider value={value}>{children}</GmContext.Provider>
}

export function useGm() {
  const ctx = useContext(GmContext)
  if (!ctx) throw new Error("useGm must be used within a GmProvider")
  return ctx
}
