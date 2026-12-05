// Canvas painting for Gold Miner. Cartoon shapes, no image assets.

import { FIELD_H, FIELD_W, GROUND_Y, PIVOT_X, PIVOT_Y, mulberry32, type MineItem } from "./data"
import { clawTip, type GameState } from "./engine"

const SKY_TOP = "#7cc6e8"
const SKY_LOW = "#bfe6f2"
const GRASS = "#5aa93f"
const GRASS_DARK = "#3f8130"
const WOOD = "#8a5a30"
const WOOD_DARK = "#653e1f"
const METAL = "#d9dee6"
const METAL_DARK = "#8d95a3"
const GOLD = "#ffc93c"
const GOLD_DARK = "#e08a1e"
const GEM = "#6fe3ff"
const GEM_DARK = "#1f9fd0"
const ROCK = "#9aa0a6"
const ROCK_DARK = "#6c7278"
const SACK = "#c98b4b"
const BOAR = "#e2748f"
const BOAR_DARK = "#b84f68"
const BARREL = "#e04a3a"
const BARREL_DARK = "#a92e22"
const INK = "#3a2415"

function earthTones(level: number) {
  const t = Math.min(1, (level - 1) * 0.07)
  const mix = (a: number[], b: number[]) =>
    `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(
      a[2] + (b[2] - a[2]) * t,
    )})`
  return {
    top: mix([166, 116, 71], [96, 63, 40]),
    mid: mix([139, 94, 56], [74, 47, 30]),
    deep: mix([110, 72, 42], [51, 32, 21]),
  }
}

interface Deco {
  key: string
  dots: { x: number; y: number; r: number; a: number }[]
}
let deco: Deco = { key: "", dots: [] }

function decoFor(level: number, seed: number) {
  const key = `${level}:${seed}`
  if (deco.key === key) return deco.dots
  const rng = mulberry32(seed * 13 + level * 977)
  const dots: Deco["dots"] = []
  for (let i = 0; i < 130; i += 1) {
    dots.push({
      x: rng() * FIELD_W,
      y: GROUND_Y + rng() * (FIELD_H - GROUND_Y),
      r: 1.5 + rng() * 4.5,
      a: 0.05 + rng() * 0.12,
    })
  }
  deco = { key, dots }
  return dots
}

function roundedBlob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, wobble: number, seed: number) {
  const rng = mulberry32(seed)
  ctx.beginPath()
  const steps = 9
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2
    const rr = r * (1 - wobble / 2 + rng() * wobble)
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr * 0.88
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

function outline(ctx: CanvasRenderingContext2D, width = 2) {
  ctx.lineWidth = width
  ctx.strokeStyle = "rgba(48,28,14,0.55)"
  ctx.stroke()
}

function drawGold(ctx: CanvasRenderingContext2D, item: MineItem) {
  roundedBlob(ctx, item.x, item.y, item.r, 0.28, item.id * 977)
  const g = ctx.createLinearGradient(item.x - item.r, item.y - item.r, item.x + item.r, item.y + item.r)
  g.addColorStop(0, "#ffe89a")
  g.addColorStop(0.5, GOLD)
  g.addColorStop(1, GOLD_DARK)
  ctx.fillStyle = g
  ctx.fill()
  outline(ctx)
  ctx.beginPath()
  ctx.ellipse(item.x - item.r * 0.3, item.y - item.r * 0.35, item.r * 0.26, item.r * 0.16, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = "rgba(255,255,255,0.75)"
  ctx.fill()
}

function drawDiamond(ctx: CanvasRenderingContext2D, item: MineItem, time: number) {
  const r = item.r
  ctx.beginPath()
  ctx.moveTo(item.x, item.y - r)
  ctx.lineTo(item.x + r, item.y - r * 0.15)
  ctx.lineTo(item.x, item.y + r)
  ctx.lineTo(item.x - r, item.y - r * 0.15)
  ctx.closePath()
  const g = ctx.createLinearGradient(item.x - r, item.y - r, item.x + r, item.y + r)
  g.addColorStop(0, "#e8fbff")
  g.addColorStop(0.55, GEM)
  g.addColorStop(1, GEM_DARK)
  ctx.fillStyle = g
  ctx.fill()
  outline(ctx)
  const twinkle = 0.5 + 0.5 * Math.sin(time * 4 + item.id)
  ctx.globalAlpha = 0.4 + twinkle * 0.6
  ctx.beginPath()
  ctx.moveTo(item.x - r * 0.9, item.y - r * 0.9)
  ctx.lineTo(item.x - r * 0.2, item.y - r * 0.2)
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.globalAlpha = 1
}

function drawRock(ctx: CanvasRenderingContext2D, item: MineItem) {
  roundedBlob(ctx, item.x, item.y, item.r, 0.22, item.id * 331)
  const g = ctx.createLinearGradient(item.x, item.y - item.r, item.x, item.y + item.r)
  g.addColorStop(0, ROCK)
  g.addColorStop(1, ROCK_DARK)
  ctx.fillStyle = g
  ctx.fill()
  outline(ctx)
}

function drawBag(ctx: CanvasRenderingContext2D, item: MineItem) {
  const r = item.r
  ctx.beginPath()
  ctx.moveTo(item.x - r * 0.5, item.y - r * 0.7)
  ctx.quadraticCurveTo(item.x - r * 1.1, item.y + r, item.x, item.y + r)
  ctx.quadraticCurveTo(item.x + r * 1.1, item.y + r, item.x + r * 0.5, item.y - r * 0.7)
  ctx.closePath()
  ctx.fillStyle = SACK
  ctx.fill()
  outline(ctx)
  ctx.beginPath()
  ctx.moveTo(item.x - r * 0.55, item.y - r * 0.7)
  ctx.lineTo(item.x + r * 0.55, item.y - r * 0.7)
  ctx.lineWidth = 4
  ctx.strokeStyle = WOOD_DARK
  ctx.stroke()
  ctx.fillStyle = "#fff6e0"
  ctx.font = "bold 15px system-ui, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText("?", item.x, item.y + r * 0.22)
}

function drawCarrotIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + r)
  ctx.lineTo(x - r * 0.55, y - r * 0.4)
  ctx.lineTo(x + r * 0.55, y - r * 0.4)
  ctx.closePath()
  ctx.fillStyle = "#f08b32"
  ctx.fill()
  outline(ctx, 1.5)
  ctx.beginPath()
  ctx.moveTo(x, y - r * 0.4)
  ctx.lineTo(x, y - r)
  ctx.lineWidth = 3
  ctx.strokeStyle = GRASS
  ctx.stroke()
}

function drawBoar(ctx: CanvasRenderingContext2D, item: MineItem) {
  const r = item.r
  const face = item.vx < 0 ? -1 : 1
  ctx.beginPath()
  ctx.ellipse(item.x, item.y, r * 1.15, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fillStyle = BOAR
  ctx.fill()
  outline(ctx)
  // head
  ctx.beginPath()
  ctx.ellipse(item.x + face * r * 0.95, item.y - r * 0.1, r * 0.55, r * 0.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = BOAR
  ctx.fill()
  outline(ctx, 1.5)
  // snout
  ctx.beginPath()
  ctx.ellipse(item.x + face * r * 1.35, item.y + r * 0.05, r * 0.22, r * 0.18, 0, 0, Math.PI * 2)
  ctx.fillStyle = BOAR_DARK
  ctx.fill()
  // eye
  ctx.beginPath()
  ctx.arc(item.x + face * r * 0.95, item.y - r * 0.28, 2.6, 0, Math.PI * 2)
  ctx.fillStyle = INK
  ctx.fill()
  // legs
  ctx.strokeStyle = BOAR_DARK
  ctx.lineWidth = 4
  for (const off of [-0.5, 0.35]) {
    ctx.beginPath()
    ctx.moveTo(item.x + off * r, item.y + r * 0.65)
    ctx.lineTo(item.x + off * r, item.y + r * 1.05)
    ctx.stroke()
  }
  if (item.carries) {
    ctx.save()
    ctx.translate(0, 0)
    const gem: MineItem = { ...item, x: item.x - face * r * 0.9, y: item.y - r * 0.85, r: 8 }
    drawDiamond(ctx, gem, 0)
    ctx.restore()
  }
}

function drawBarrel(ctx: CanvasRenderingContext2D, item: MineItem, time: number) {
  const r = item.r
  roundRectPath(ctx, item.x - r * 0.72, item.y - r, r * 1.44, r * 2, 5)
  const g = ctx.createLinearGradient(item.x - r, item.y, item.x + r, item.y)
  g.addColorStop(0, BARREL_DARK)
  g.addColorStop(0.45, BARREL)
  g.addColorStop(1, BARREL_DARK)
  ctx.fillStyle = g
  ctx.fill()
  outline(ctx)
  ctx.strokeStyle = "rgba(255,235,200,0.85)"
  ctx.lineWidth = 2.5
  for (const off of [-0.45, 0.45]) {
    ctx.beginPath()
    ctx.moveTo(item.x - r * 0.72, item.y + r * off)
    ctx.lineTo(item.x + r * 0.72, item.y + r * off)
    ctx.stroke()
  }
  // fuse + spark
  ctx.beginPath()
  ctx.moveTo(item.x, item.y - r)
  ctx.quadraticCurveTo(item.x + 6, item.y - r - 8, item.x + 1, item.y - r - 13)
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.stroke()
  const flick = 2 + Math.abs(Math.sin(time * 9 + item.id)) * 2.4
  ctx.beginPath()
  ctx.arc(item.x + 1, item.y - r - 14, flick, 0, Math.PI * 2)
  ctx.fillStyle = "#ffd36b"
  ctx.fill()
}

function drawItem(ctx: CanvasRenderingContext2D, item: MineItem, time: number) {
  switch (item.kind) {
    case "gold_small":
    case "gold_med":
    case "gold_large":
      drawGold(ctx, item)
      break
    case "diamond":
      drawDiamond(ctx, item, time)
      break
    case "rock_small":
    case "rock_med":
    case "rock_large":
      drawRock(ctx, item)
      break
    case "bag":
      drawBag(ctx, item)
      break
    case "carrot":
      drawCarrotIcon(ctx, item.x, item.y, item.r)
      break
    case "boar":
      drawBoar(ctx, item)
      break
    case "barrel":
      drawBarrel(ctx, item, time)
      break
  }
}

function drawRig(ctx: CanvasRenderingContext2D) {
  // wooden frame
  ctx.fillStyle = WOOD
  ctx.fillRect(PIVOT_X - 40, PIVOT_Y - 30, 8, 34)
  ctx.fillRect(PIVOT_X + 32, PIVOT_Y - 30, 8, 34)
  ctx.fillStyle = WOOD_DARK
  ctx.fillRect(PIVOT_X - 46, PIVOT_Y - 36, 92, 10)
  // pulley
  ctx.beginPath()
  ctx.arc(PIVOT_X, PIVOT_Y - 8, 9, 0, Math.PI * 2)
  ctx.fillStyle = METAL
  ctx.fill()
  ctx.strokeStyle = METAL_DARK
  ctx.lineWidth = 3
  ctx.stroke()
}

function drawClaw(ctx: CanvasRenderingContext2D, s: GameState) {
  const tip = clawTip(s)
  ctx.save()
  ctx.strokeStyle = METAL_DARK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(PIVOT_X, PIVOT_Y - 8)
  ctx.lineTo(tip.x, tip.y)
  ctx.stroke()
  // chain links
  const links = Math.max(1, Math.floor(s.rope / 9))
  for (let i = 1; i < links; i += 1) {
    const t = i / links
    ctx.beginPath()
    ctx.arc(PIVOT_X + (tip.x - PIVOT_X) * t, PIVOT_Y - 8 + (tip.y - (PIVOT_Y - 8)) * t, 2.2, 0, Math.PI * 2)
    ctx.fillStyle = METAL
    ctx.fill()
  }
  ctx.translate(tip.x, tip.y)
  ctx.rotate(-s.angle)
  const open = s.grabbed ? 0.15 : 0.6
  ctx.strokeStyle = METAL
  ctx.lineWidth = 4.5
  ctx.lineCap = "round"
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(0, -2)
    ctx.quadraticCurveTo(dir * 9 * (0.5 + open), 4, dir * 9, 13)
    ctx.stroke()
  }
  roundRectPath(ctx, -6, -8, 12, 8, 3)
  ctx.fillStyle = METAL
  ctx.fill()
  ctx.strokeStyle = METAL_DARK
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

export function render(ctx: CanvasRenderingContext2D, s: GameState, time: number) {
  const tones = earthTones(s.plan.level)
  ctx.save()
  if (s.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake)
  }

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, SKY_TOP)
  sky.addColorStop(1, SKY_LOW)
  ctx.fillStyle = sky
  ctx.fillRect(-20, -20, FIELD_W + 40, GROUND_Y + 20)

  // earth
  const earth = ctx.createLinearGradient(0, GROUND_Y, 0, FIELD_H)
  earth.addColorStop(0, tones.top)
  earth.addColorStop(0.5, tones.mid)
  earth.addColorStop(1, tones.deep)
  ctx.fillStyle = earth
  ctx.fillRect(-20, GROUND_Y, FIELD_W + 40, FIELD_H - GROUND_Y + 20)

  // grass cap
  ctx.fillStyle = GRASS
  ctx.fillRect(-20, GROUND_Y - 8, FIELD_W + 40, 10)
  ctx.fillStyle = GRASS_DARK
  ctx.fillRect(-20, GROUND_Y + 1, FIELD_W + 40, 3)

  // pebble texture
  for (const d of decoFor(s.plan.level, s.seed)) {
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(20,10,4,${d.a})`
    ctx.fill()
  }

  drawRig(ctx)

  for (const item of s.items) {
    if (item.gone && item !== s.grabbed) continue
    drawItem(ctx, item, time)
  }

  drawClaw(ctx, s)

  // sparks
  for (const p of s.sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life))
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.tone === "smoke" ? 5 : 3, 0, Math.PI * 2)
    ctx.fillStyle =
      p.tone === "gold" ? GOLD : p.tone === "gem" ? GEM : p.tone === "blast" ? "#ff8a3c" : "rgba(90,70,55,0.7)"
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // floating labels
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life))
    ctx.font = "bold 16px system-ui, sans-serif"
    const rise = (1 - f.life) * 22
    ctx.lineWidth = 4
    ctx.strokeStyle = "rgba(40,22,10,0.8)"
    ctx.strokeText(f.text, f.x, f.y - rise)
    ctx.fillStyle = f.tone === "gem" ? GEM : f.tone === "power" ? "#b6ff7a" : f.tone === "bad" ? "#ffd9c9" : GOLD
    ctx.fillText(f.text, f.x, f.y - rise)
  }
  ctx.globalAlpha = 1
  ctx.restore()
}
