"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { api } from "@/lib/api"
import { EMPTY_RECORD, sanitizeRecord, type GameRecord } from "@/lib/gm/data"

interface GoldMinerMeResponse {
  success: boolean
  stats?: {
    bestLevel?: number | string
    bestScore?: number | string
    games?: number | string
    lifetime?: number | string
  }
}

interface GmValue {
  ready: boolean
  record: GameRecord
  statsError: string
  refreshStats: () => Promise<boolean>
}

const GmContext = createContext<GmValue | undefined>(undefined)

export function GmProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = usePiAuth()
  const [ready, setReady] = useState(false)
  const [record, setRecord] = useState<GameRecord>(EMPTY_RECORD)
  const [statsError, setStatsError] = useState("")

  const refreshStats = useCallback(async (): Promise<boolean> => {
    try {
      const { data } = await api.get<GoldMinerMeResponse>("/api/goldminer/me", {
        cache: "no-store",
      })
      if (!data?.success || !data.stats) {
        throw new Error("The server did not return player statistics.")
      }
      // MySQL aggregate values may be returned as strings; sanitizeRecord normalizes them.
      const serverRecord = sanitizeRecord(data.stats)
      setRecord(serverRecord)
      setStatsError("")
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load your saved statistics."
      setStatsError(message)
      return false
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      setReady(false)
      setRecord(EMPTY_RECORD)
      setStatsError("")
      return
    }
    let active = true
    setReady(false)
    void (async () => {
      const ok = await refreshStats()
      if (active) {
        if (!ok) setRecord(EMPTY_RECORD)
        setReady(true)
      }
    })()
    return () => {
      active = false
    }
  }, [isAuthenticated, refreshStats])

  return (
    <GmContext.Provider value={{ ready, record, statsError, refreshStats }}>
      {children}
    </GmContext.Provider>
  )
}

export function useGm() {
  const ctx = useContext(GmContext)
  if (!ctx) throw new Error("useGm must be used within a GmProvider")
  return ctx
}
