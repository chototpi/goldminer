// Synthesized arcade sound effects adapted from the classic Gold Miner audio system.
// No external audio assets are required.
export type GameSound =
  | "hook" | "gold" | "diamond" | "rock" | "boar" | "bag"
  | "bonus" | "power" | "carrot" | "bomb" | "barrel" | "victory" | "gameOver" | "tick"

type Wave = OscillatorType

let audioContext: AudioContext | null = null
let master: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let enabled = true
let reelTimer: number | null = null
let reelStep = 0

function getContext() {
  if (typeof window === "undefined") return null
  const AudioContextClass =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioContext) {
    audioContext = new AudioContextClass()
    master = audioContext.createGain()
    master.gain.value = enabled ? 0.7 : 0
    master.connect(audioContext.destination)
  }
  return audioContext
}

export function unlockGameSound() {
  const ctx = getContext()
  // Mobile browsers (especially iOS/Pi Browser) may reject or defer the
  // first resume attempt. Keep retrying on subsequent user gestures.
  if (ctx?.state === "suspended") {
    void ctx.resume().catch(() => {
      // A later user interaction will try to resume the context again.
    })
  }
}

export function setGameSoundEnabled(value: boolean) {
  enabled = value
  const ctx = getContext()
  if (ctx && master) master.gain.setTargetAtTime(value ? 0.7 : 0, ctx.currentTime, 0.02)
  if (value) unlockGameSound()
  else stopGameReel()
  try {
    window.localStorage.setItem("gm.sound.enabled", value ? "1" : "0")
  } catch {
    // Storage may be unavailable in private browsing; audio still works for this session.
  }
}

export function isGameSoundEnabled() {
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem("gm.sound.enabled")
      if (saved !== null) enabled = saved === "1"
    } catch {
      // Keep the in-memory preference.
    }
  }
  return enabled
}

function tone(type: Wave, f0: number, f1: number, duration: number, volume: number, delay = 0) {
  const ctx = audioContext
  if (!ctx || !master) return
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(f0, start)
  if (f1 !== f0) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, f1), start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(master)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.03)
}

function noise(duration: number, volume: number, fromHz: number, toHz: number) {
  const ctx = audioContext
  if (!ctx || !master) return
  if (!noiseBuffer) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
    noiseBuffer = buffer
  }
  const start = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = noiseBuffer
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(fromHz, start)
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, toHz), start + duration)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  source.start(start)
  source.stop(start + duration + 0.03)
}

export function playGameSound(sound: GameSound) {
  if (!enabled || !audioContext || audioContext.state !== "running") return
  switch (sound) {
    case "hook": tone("sine", 520, 240, 0.14, 0.25); break
    case "gold":
      tone("triangle", 988, 988, 0.12, 0.25)
      tone("triangle", 1319, 1319, 0.2, 0.25, 0.08)
      break
    case "diamond":
      tone("sine", 1319, 1319, 0.12, 0.25)
      tone("sine", 1760, 1760, 0.12, 0.25, 0.07)
      tone("sine", 2349, 2349, 0.35, 0.28, 0.14)
      break
    case "rock":
      tone("square", 150, 80, 0.14, 0.2)
      noise(0.1, 0.15, 900, 200)
      break
    case "boar":
      tone("sawtooth", 640, 300, 0.22, 0.14)
      tone("sawtooth", 560, 280, 0.2, 0.1, 0.1)
      break
    case "bag":
      tone("triangle", 440, 440, 0.1, 0.22)
      tone("triangle", 660, 660, 0.1, 0.22, 0.08)
      tone("triangle", 880, 880, 0.22, 0.25, 0.16)
      break
    case "bonus":
      tone("triangle", 660, 660, 0.12, 0.22)
      tone("triangle", 880, 880, 0.14, 0.22, 0.1)
      tone("triangle", 1180, 1180, 0.2, 0.24, 0.2)
      break
    case "power":
      tone("sawtooth", 350, 1400, 0.4, 0.16)
      tone("triangle", 1400, 1400, 0.2, 0.2, 0.4)
      break
    case "carrot": tone("sawtooth", 320, 190, 0.35, 0.16); break
    case "bomb": tone("sine", 1400, 500, 0.18, 0.18); break
    case "barrel":
      noise(0.7, 0.55, 2400, 70)
      tone("sine", 110, 35, 0.55, 0.5)
      break
    case "victory":
      tone("square", 523, 523, 0.14, 0.18)
      tone("square", 659, 659, 0.14, 0.18, 0.13)
      tone("square", 784, 784, 0.14, 0.18, 0.26)
      tone("square", 1047, 1047, 0.5, 0.2, 0.39)
      break
    case "gameOver":
      tone("triangle", 392, 392, 0.2, 0.25)
      tone("triangle", 330, 330, 0.2, 0.25, 0.2)
      tone("triangle", 262, 262, 0.2, 0.25, 0.4)
      tone("triangle", 196, 196, 0.6, 0.28, 0.6)
      break
    case "tick": tone("square", 880, 880, 0.04, 0.1); break
  }
}

export function startGameReel(heavy: boolean) {
  if (reelTimer !== null || !enabled || !audioContext || audioContext.state !== "running") return
  const interval = heavy ? 150 : 95
  reelTimer = window.setInterval(() => {
    reelStep += 1
    const base = heavy ? 110 : 170
    tone("square", reelStep % 2 ? base : base * 1.25, base * 0.9, 0.05, 0.07)
  }, interval)
}

export function stopGameReel() {
  if (reelTimer !== null) {
    window.clearInterval(reelTimer)
    reelTimer = null
  }
}
