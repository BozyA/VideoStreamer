import Link from "next/link";
import type { Match } from "@/lib/types";
import {
  cn,
  compactNumber,
  formatKickoff,
  sportEmoji,
  tierBadgeClasses,
  tierLabel,
  timeUntil,
} from "@/lib/utils";

export function MatchCard({ match }: { match: Match }) {
  const isLive = match.status === "live";
  const isEnded = match.status === "ended";

  return (
    <Link
      href={`/watch/${match.id}`}
      className="group card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-brand-500/30 hover:shadow-2xl hover:shadow-brand-500/10"
    >
      <div className="relative aspect-video overflow-hidden">
        {match.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={match.thumbnail_url}
            alt={match.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-ink-600 text-5xl">
            {sportEmoji(match.sport)}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/20 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          {isLive && (
            <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white animate-pulse-ring">
              <span className="live-dot bg-white" /> Live
            </span>
          )}
          {isEnded && (
            <span className="rounded-full bg-ink-600 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-300">
              Ended
            </span>
          )}
          {match.status === "scheduled" && (
            <span className="rounded-full bg-ink-800/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-white/10">
              {timeUntil(match.start_time)}
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase",
              tierBadgeClasses(match.access_tier)
            )}
          >
            {match.access_tier === "ppv"
              ? `PPV · KES ${match.ppv_price}`
              : tierLabel(match.access_tier)}
          </span>
        </div>

        {isLive && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
            👁 {compactNumber(match.viewer_count)}
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-brand-400">
          <span>{sportEmoji(match.sport)}</span>
          <span>{match.competition || match.sport}</span>
        </div>
        <h3 className="mt-1.5 line-clamp-1 font-bold text-white">{match.title}</h3>

        {match.home_team && match.away_team && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-ink-800/60 px-3 py-2 text-sm">
            <span className="font-medium text-slate-200">{match.home_team}</span>
            {isLive || isEnded ? (
              <span className="rounded-md bg-ink-900 px-2 py-0.5 font-mono font-bold text-white">
                {match.home_score} – {match.away_score}
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                {formatKickoff(match.start_time)}
              </span>
            )}
            <span className="font-medium text-slate-200">{match.away_team}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
