import type { AccessTier } from "./types";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatKickoff(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeUntil(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Starting soon";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `in ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `in ${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `in ${days}d ${hours % 24}h`;
}

export function compactNumber(n: number): string {
  return Intl.NumberFormat(undefined, { notation: "compact" }).format(n);
}

export function tierLabel(tier: AccessTier): string {
  switch (tier) {
    case "free":
      return "Free";
    case "basic":
      return "Basic";
    case "premium":
      return "Premium";
    case "ppv":
      return "PPV";
  }
}

export function tierBadgeClasses(tier: AccessTier): string {
  switch (tier) {
    case "free":
      return "bg-brand-500/15 text-brand-300 ring-1 ring-brand-500/30";
    case "basic":
      return "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30";
    case "premium":
      return "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30";
    case "ppv":
      return "bg-fuchsia-500/15 text-fuchsia-300 ring-1 ring-fuchsia-500/30";
  }
}

export function sportEmoji(sport: string): string {
  const map: Record<string, string> = {
    football: "⚽",
    soccer: "⚽",
    boxing: "🥊",
    basketball: "🏀",
    motorsport: "🏎️",
    tennis: "🎾",
    cricket: "🏏",
    rugby: "🏉",
  };
  return map[sport.toLowerCase()] || "🏟️";
}
