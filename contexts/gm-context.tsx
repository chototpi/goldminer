"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { api } from "@/lib/api"
import { EMPTY_RECORD, recordToBlob, sanitizeRecord, type GameRecord } from "@/lib/gm/data"
import { KEY_RECORD, KeyWriter, makeMemStore, storeOf, type StoreApi } from "@/lib/gm/store"

interface GmValue {
  ready: boolean
  storageTrouble: boolean
  record: GameRecord
  submitRun: (level: number, score: number, runId: string, durationSeconds: number) => Promise<void>
}

const GmContext = createContext<GmValue | undefined>(undefined)

export function GmProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, sdk } = usePiAuth()
  const [ready, setReady] = useState(false)
  const [storageTrouble, setStorageTrouble] = useState(false)
  const [record, setRecord] = useState<GameRecord>(EMPTY_RECORD)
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
    (level: number, score: number, runId: string, durationSeconds: number) => {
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
      return api.post("/api/goldminer/scores", {
        runId, score: Math.max(0, Math.round(score)), level: Math.max(1, Math.floor(level)), durationSeconds,
      }).then(({ data }) => {
        if (!data?.recorded) throw new Error("The server did not confirm this game score.")
      }).catch((error) => {
        console.error("[Gold Miner] Score submission failed:", error)
        throw error
      })
    },
    [writer],
  )

  const value: GmValue = { ready, storageTrouble, record, submitRun }
  return <GmContext.Provider value={value}>{children}</GmContext.Provider>
}

export function useGm() {
  const ctx = useContext(GmContext)
  if (!ctx) throw new Error("useGm must be used within a GmProvider")
  return ctx
}
