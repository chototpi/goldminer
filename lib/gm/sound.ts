// Lightweight synthesized arcade sounds using Web Audio; no external assets required.
export type GameSound =
  | "hook" | "gold" | "diamond" | "rock" | "boar" | "bag"
  | "bonus" | "power" | "carrot" | "bomb" | "barrel" | "victory" | "gameOver"

let audioContext: AudioContext | null = null
let enabled = true

function context() {
  if (typeof window === "undefined") return null
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioContext) audioContext = new AudioContextClass()
  return audioContext
}

export function setGameSoundEnabled(value: boolean) {
  enabled = value
  if (value) unlockGameSound()
}

export function isGameSoundEnabled() {
  return enabled
}

export function unlockGameSound() {
  const ctx = context()
  if (ctx?.state === "suspended") void ctx.resume()
}

function tone(ctx: AudioContext, frequency: number, duration: number, type: OscillatorType, volume: number, delay = 0, endFrequency?: number) {
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export function playGameSound(sound: GameSound) {
  if (!enabled) return
  const ctx = context()
  if (!ctx || ctx.state !== "running") return
  switch (sound) {
    case "hook": tone(ctx, 520, 0.09, "triangle", 0.045, 0, 260); break
    case "gold": tone(ctx, 760, 0.12, "sine", 0.07); tone(ctx, 1040, 0.16, "sine", 0.05, 0.07); break
    case "diamond": tone(ctx, 1050, 0.18, "sine", 0.075); tone(ctx, 1480, 0.22, "sine", 0.06, 0.09); tone(ctx, 1900, 0.24, "sine", 0.04, 0.18); break
    case "rock": tone(ctx, 180, 0.16, "triangle", 0.07, 0, 90); break
    case "boar": tone(ctx, 260, 0.12, "sawtooth", 0.045, 0, 130); tone(ctx, 190, 0.12, "sawtooth", 0.035, 0.13, 100); break
    case "bag": tone(ctx, 520, 0.1, "triangle", 0.05); break
    case "bonus": tone(ctx, 660, 0.12, "sine", 0.06); tone(ctx, 880, 0.14, "sine", 0.06, 0.1); tone(ctx, 1180, 0.2, "sine", 0.05, 0.2); break
    case "power": tone(ctx, 420, 0.12, "triangle", 0.06, 0, 840); tone(ctx, 840, 0.2, "sine", 0.06, 0.12, 1260); break
    case "carrot": tone(ctx, 300, 0.16, "triangle", 0.045, 0, 220); break
    case "bomb": tone(ctx, 150, 0.28, "sawtooth", 0.09, 0, 45); break
    case "barrel": tone(ctx, 110, 0.38, "sawtooth", 0.1, 0, 35); tone(ctx, 75, 0.28, "triangle", 0.06, 0.08, 30); break
    case "victory": tone(ctx, 660, 0.18, "triangle", 0.06); tone(ctx, 880, 0.18, "triangle", 0.06, 0.16); tone(ctx, 1100, 0.32, "triangle", 0.07, 0.32); break
    case "gameOver": tone(ctx, 440, 0.22, "triangle", 0.06, 0, 330); tone(ctx, 330, 0.3, "triangle", 0.06, 0.2, 180); break
  }
}
