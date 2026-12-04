"use client"

import type React from "react"

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ")
}

/* ------------------------------- icons ------------------------------- */

type IconProps = { className?: string }

export function IconArrowDown({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} aria-hidden="true">
      <path d="M12 5v14" strokeLinecap="round" />
      <path d="M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}


export function IconArrowRight({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconLogOut({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M10 17l5-5-5-5M15 12H3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" strokeLinecap="round" />
    </svg>
  )
}

export function IconBomb({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <circle cx="10" cy="15" r="6" />
      <path d="M15 10l2-2" strokeLinecap="round" />
      <path d="M17 8c1-1 3-1 4 0" strokeLinecap="round" />
    </svg>
  )
}

export function IconClock({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconTarget({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconTrophy({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5a3 3 0 0 0 3 3M16 6h3a3 3 0 0 1-3 3" strokeLinecap="round" />
      <path d="M12 13v4M9 20h6" strokeLinecap="round" />
    </svg>
  )
}

export function IconPlay({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </svg>
  )
}

export function IconPause({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="7" y="5" width="4" height="14" rx="1.4" />
      <rect x="13" y="5" width="4" height="14" rx="1.4" />
    </svg>
  )
}

export function IconSparkle({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2l2.2 6.2L20.5 10l-6.3 1.8L12 18l-2.2-6.2L3.5 10l6.3-1.8L12 2Z" />
    </svg>
  )
}

export function IconRefresh({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.6-5.9" strokeLinecap="round" />
      <path d="M20 4v5h-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconLayers({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M12 3l9 5-9 5-9-5 9-5Z" strokeLinejoin="round" />
      <path d="M3 13l9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function GoldMinerLogo({ className }: IconProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center justify-center rounded-xl border-2 border-[color:var(--gm-line)] bg-[color:var(--gm-earth)] shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-[68%] w-[68%]">
        <path d="M6 8h20" stroke="var(--gm-steel)" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 8v9" stroke="var(--gm-steel)" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 24c-1-4 1-6 5-6s6 2 5 6" fill="var(--primary)" stroke="var(--gm-line)" strokeWidth="1.6" />
        <path d="M12 17c-2 1-3 3-3 5M20 17c2 1 3 3 3 5" stroke="var(--gm-steel)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  )
}

/* ------------------------------ primitives ------------------------------ */

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "outline" | "ghost"
  size?: "md" | "lg"
}

export function Button({ variant = "primary", size = "md", className, children, ...rest }: ButtonProps) {
  const base =
    "gm-press inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition-colors disabled:opacity-50 disabled:pointer-events-none"
  const sizes = size === "lg" ? "px-6 py-3.5 text-base" : "px-4 py-2.5 text-sm"
  const tones: Record<string, string> = {
    primary:
      "bg-primary text-primary-foreground border-2 border-[color:var(--gm-line)] shadow-[0_4px_0_var(--gm-line)] hover:brightness-105",
    accent:
      "bg-accent text-accent-foreground border-2 border-[color:var(--gm-line)] shadow-[0_4px_0_var(--gm-line)] hover:brightness-105",
    outline: "border-2 border-[color:var(--gm-line)] bg-card text-foreground hover:bg-secondary",
    ghost: "text-foreground/80 hover:bg-secondary",
  }
  return (
    <button type="button" className={cx(base, sizes, tones[variant], className)} {...rest}>
      {children}
    </button>
  )
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cx(
        "rounded-2xl border-2 border-[color:var(--gm-line)] bg-card p-4 shadow-[0_4px_0_rgba(0,0,0,0.25)]",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function Pill({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode
  tone?: "muted" | "gold" | "accent" | "bad"
  className?: string
}) {
  const tones: Record<string, string> = {
    muted: "bg-secondary text-foreground/80",
    gold: "bg-primary text-primary-foreground",
    accent: "bg-accent text-accent-foreground",
    bad: "bg-destructive text-primary-foreground",
  }
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function StatTile({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon?: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col gap-1 rounded-xl border-2 border-[color:var(--gm-line)] bg-secondary px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/60">
        {icon}
        {label}
      </span>
      <span className="gm-display gm-nums flex w-full items-center justify-center text-center text-xl leading-none">{value}</span>
    </div>
  )
}

export function ProgressBar({ pct, tone = "gold" }: { pct: number; tone?: "gold" | "accent" }) {
  const clamped = Math.max(0, Math.min(100, pct))
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[color:var(--gm-line)] bg-[color:var(--gm-earth)]">
      <div
        className={cx("h-full rounded-full transition-[width] duration-300", tone === "gold" ? "bg-primary" : "bg-accent")}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export function Spinner({ className }: IconProps) {
  return (
    <span
      className={cx(
        "gm-anim-spin inline-block rounded-full border-2 border-foreground/25 border-t-primary",
        className ?? "h-6 w-6",
      )}
      aria-hidden="true"
    />
  )
}

export function LoadingScreen({ message }: { message: string }) {
  return (
    <main className="gm-app-bg flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
      <GoldMinerLogo className="h-16 w-16" />
      <h1 className="gm-display text-2xl">Gold Miner</h1>
      <div className="flex items-center gap-2 text-sm text-foreground/70">
        <Spinner className="h-4 w-4" />
        <span>{message}</span>
      </div>
    </main>
  )
}

export function StorageNotice({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <div
      role="status"
      className="gm-anim-fade-in pointer-events-none fixed inset-x-0 bottom-4 z-50 mx-auto w-fit max-w-[92%] rounded-full border-2 border-[color:var(--gm-line)] bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-lg"
    >
      Saving your best scores is taking a moment — keep playing, nothing is lost.
    </div>
  )
}
