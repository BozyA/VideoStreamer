"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/store";
import type { Match, MatchPlayback } from "@/lib/types";
import { VideoPlayer } from "@/components/VideoPlayer";
import { LiveChat } from "@/components/LiveChat";
import {
  compactNumber,
  formatKickoff,
  sportEmoji,
  tierBadgeClasses,
  tierLabel,
} from "@/lib/utils";

export default function WatchPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = Number(params.id);
  const { user } = useAuth();

  const [match, setMatch] = useState<Match | null>(null);
  const [playback, setPlayback] = useState<MatchPlayback | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);

  async function load() {
    try {
      const [m, pb] = await Promise.all([
        api.getMatch(matchId),
        api.getPlayback(matchId),
      ]);
      setMatch(m);
      setPlayback(pb);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!Number.isNaN(matchId)) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId, user?.id]);

  async function handleSubscribe(plan: string) {
    setBusy(true);
    try {
      await api.subscribe(plan);
      await useAuth.getState().hydrate();
      await load();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePpv() {
    setBusy(true);
    try {
      await api.buyPpv(matchId);
      await load();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="aspect-video w-full animate-pulse rounded-2xl bg-ink-700/50" />
      </div>
    );
  }

  if (notFound || !match) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-white">Match not found</h1>
        <Link href="/" className="btn-primary mt-6">
          Back home
        </Link>
      </div>
    );
  }

  const isLive = match.status === "live";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left: player + info */}
        <div>
          {playback?.access_granted && playback.stream_url ? (
            <VideoPlayer src={playback.stream_url} poster={match.thumbnail_url} />
          ) : (
            <AccessGate
              match={match}
              reason={playback?.reason ?? "login_required"}
              user={user}
              busy={busy}
              onLogin={() => router.push(`/login?next=/watch/${matchId}`)}
              onSubscribe={handleSubscribe}
              onPpv={handlePpv}
            />
          )}

          {/* Title row */}
          <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-brand-400">
                <span>{sportEmoji(match.sport)}</span>
                <span>{match.competition || match.sport}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${tierBadgeClasses(
                    match.access_tier
                  )}`}
                >
                  {tierLabel(match.access_tier)}
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-black text-white">{match.title}</h1>
            </div>
            {isLive && (
              <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold uppercase text-white">
                <span className="live-dot bg-white animate-pulse" /> Live ·{" "}
                {compactNumber(match.viewer_count)} watching
              </span>
            )}
          </div>

          {/* Scoreboard */}
          {match.home_team && match.away_team && (
            <div className="mt-5 flex items-center justify-center gap-6 rounded-2xl border border-white/5 bg-ink-700/50 p-6">
              <TeamSide name={match.home_team} logo={match.home_logo} />
              <div className="text-center">
                {match.status === "scheduled" ? (
                  <div className="text-sm text-slate-400">
                    {formatKickoff(match.start_time)}
                  </div>
                ) : (
                  <div className="font-mono text-4xl font-black text-white">
                    {match.home_score}
                    <span className="mx-2 text-slate-600">:</span>
                    {match.away_score}
                  </div>
                )}
              </div>
              <TeamSide name={match.away_team} logo={match.away_logo} reverse />
            </div>
          )}

          {match.description && (
            <p className="mt-5 text-slate-400">{match.description}</p>
          )}
        </div>

        {/* Right: chat */}
        <div className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
          <LiveChat matchId={matchId} />
        </div>
      </div>
    </div>
  );
}

function TeamSide({
  name,
  logo,
  reverse,
}: {
  name: string;
  logo?: string;
  reverse?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 ${reverse ? "flex-row-reverse text-right" : ""}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 ring-1 ring-white/10">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={name} className="h-8 w-8 object-contain" />
        ) : (
          <span className="text-sm font-bold text-slate-400">
            {name.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>
      <span className="font-bold text-white">{name}</span>
    </div>
  );
}

function AccessGate({
  match,
  reason,
  user,
  busy,
  onLogin,
  onSubscribe,
  onPpv,
}: {
  match: Match;
  reason: string;
  user: { id: number } | null;
  busy: boolean;
  onLogin: () => void;
  onSubscribe: (plan: string) => void;
  onPpv: () => void;
}) {
  return (
    <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-ink-800 text-center">
      {match.thumbnail_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={match.thumbnail_url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20 blur-sm"
        />
      )}
      <div className="relative z-10 max-w-md px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-500/20 text-2xl">
          🔒
        </div>
        {reason === "login_required" && (
          <>
            <h3 className="mt-4 text-xl font-bold text-white">
              Log in to keep watching
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Create a free account to watch live events and join the chat.
            </p>
            <button onClick={onLogin} className="btn-primary mt-5 px-6 py-3">
              Log in / Sign up
            </button>
          </>
        )}
        {reason === "ppv_required" && (
          <>
            <h3 className="mt-4 text-xl font-bold text-white">
              Pay-per-view event
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Unlock {match.title} for a one-time payment.
            </p>
            {user ? (
              <button
                onClick={onPpv}
                disabled={busy}
                className="btn-primary mt-5 px-6 py-3"
              >
                {busy ? "Processing…" : `Unlock for KES ${match.ppv_price}`}
              </button>
            ) : (
              <button onClick={onLogin} className="btn-primary mt-5 px-6 py-3">
                Log in to purchase
              </button>
            )}
          </>
        )}
        {reason === "subscription_required" && (
          <>
            <h3 className="mt-4 text-xl font-bold text-white">
              {tierLabel(match.access_tier)} subscription required
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Upgrade your plan to watch this and hundreds of other events.
            </p>
            {user ? (
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={() => onSubscribe(match.access_tier)}
                  disabled={busy}
                  className="btn-primary px-6 py-3"
                >
                  {busy ? "Processing…" : `Get ${tierLabel(match.access_tier)}`}
                </button>
                <Link href="/pricing" className="btn-ghost px-6 py-3">
                  Compare plans
                </Link>
              </div>
            ) : (
              <button onClick={onLogin} className="btn-primary mt-5 px-6 py-3">
                Log in to subscribe
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
