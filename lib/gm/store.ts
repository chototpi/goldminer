// Durable per-user storage helpers (Pi user-state), with debounce + backoff.

export interface StoreApi {
  get: (key: string) => Promise<{ blob: Record<string, unknown> } | null>
  set: (key: string, blob: Record<string, unknown>) => Promise<void>
}

export const KEY_RECORD = "gm.record"

export function makeMemStore(): StoreApi {
  const mem = new Map<string, Record<string, unknown>>()
  return {
    async get(key) {
      const blob = mem.get(key)
      return blob ? { blob } : null
    },
    async set(key, blob) {
      mem.set(key, blob)
    },
  }
}

/** Picks the durable per-user store off whatever the platform hands us. */
export function storeOf(sdk: unknown): StoreApi {
  const candidate = sdk as { userState?: unknown; state?: unknown } | null
  const pick = (value: unknown): StoreApi | null => {
    if (!value || typeof value !== "object") return null
    const api = value as { get?: unknown; set?: unknown }
    if (typeof api.get === "function" && typeof api.set === "function") {
      return value as StoreApi
    }
    return null
  }
  return pick(candidate?.userState) ?? pick(candidate?.state) ?? makeMemStore()
}

/**
 * One writer per key: debounces bursts, keeps a minimum gap between writes
 * (per key and across keys) and retries with backoff without dropping data.
 */
export class KeyWriter {
  private static lastAny = 0
  private timer: ReturnType<typeof setTimeout> | null = null
  private pending: Record<string, unknown> | null = null
  private inFlight = false
  private lastWrite = 0
  private backoff = 0

  constructor(
    private store: StoreApi,
    private key: string,
    private delay: number,
    private onTrouble: () => void,
  ) {}

  queue(blob: Record<string, unknown>) {
    this.pending = blob
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flush(), this.delay + this.backoff)
  }

  now(blob: Record<string, unknown>) {
    this.pending = blob
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    void this.flush()
  }

  private async flush() {
    if (this.inFlight || !this.pending) return
    const wait = Math.max(
      5200 - (Date.now() - this.lastWrite),
      1100 - (Date.now() - KeyWriter.lastAny),
    )
    if (wait > 0) {
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => this.flush(), wait)
      return
    }
    const blob = this.pending
    this.inFlight = true
    try {
      await this.store.set(this.key, blob)
      if (this.pending === blob) this.pending = null
      this.lastWrite = Date.now()
      KeyWriter.lastAny = Date.now()
      this.backoff = 0
    } catch {
      this.backoff = this.backoff ? Math.min(30000, Math.round(this.backoff * 1.8)) : 3000
      this.onTrouble()
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => this.flush(), this.backoff)
    } finally {
      this.inFlight = false
    }
  }

  flushNow() {
    if (this.pending) void this.flush()
  }
}
