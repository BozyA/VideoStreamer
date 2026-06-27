"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Match } from "@/lib/types";
import { MatchCard } from "@/components/MatchCard";
import { compactNumber } from "@/lib/utils";

export default function HomePage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listMatches()
      .then(setMatches)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const live = matches.filter((m) => m.status === "live");
  const upcoming = matches.filter((m) => m.status === "scheduled");
  const featured = live[0] ?? upcoming[0];
  const totalViewers = live.reduce((s, m) => s + m.viewer_count, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-ink-700/40 p-8 sm:p-12">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-600/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-400 ring-1 ring-red-500/30">
            <span className="live-dot animate-pulse" /> {live.length} live now
            {totalViewers > 0 && (
              <span className="text-red-300/70">
                · {compactNumber(totalViewers)} watching
              </span>
            )}
          </span>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
            The game lives <span className="text-brand-400">here.</span>
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Football, boxing, basketball and more — streamed live from the ground
            in adaptive HD. One screen, thousands of fans, zero buffering drama.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {featured && (
              <Link href={`/watch/${featured.id}`} className="btn-primary px-6 py-3 text-base">
                ▶ Watch {featured.status === "live" ? "live" : "featured"}
              </Link>
            )}
            <Link href="/schedule" className="btn-ghost px-6 py-3 text-base">
              View schedule
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <p className="mt-6 rounded-xl bg-red-500/10 p-4 text-sm text-red-300 ring-1 ring-red-500/20">
          Couldn&apos;t reach the API ({error}). Is the backend running on{" "}
          <code>http://localhost:8000</code>?
        </p>
      )}

      {/* Live now */}
      <Section
        title="Live now"
        badge={live.length}
        empty="No live events right now — check the schedule."
        loading={loading}
        matches={live}
      />

      {/* Upcoming */}
      <Section
        title="Upcoming"
        empty="Nothing scheduled yet."
        loading={loading}
        matches={upcoming}
      />
    </div>
  );
}

function Section({
  title,
  badge,
  empty,
  loading,
  matches,
}: {
  title: string;
  badge?: number;
  empty: string;
  loading: boolean;
  matches: Match[];
}) {
  return (
    <section className="mt-12">
      <div className="mb-5 flex items-center gap-3">
        <h2 className="text-xl font-bold text-white">{title}</h2>
        {badge !== undefined && badge > 0 && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            {badge}
          </span>
        )}
      </div>
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card aspect-[4/3] animate-pulse bg-ink-700/40" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">
          {empty}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </section>
  );
}
