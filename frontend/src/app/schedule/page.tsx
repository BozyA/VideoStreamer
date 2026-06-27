"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { Match } from "@/lib/types";
import { MatchCard } from "@/components/MatchCard";
import { cn, sportEmoji } from "@/lib/utils";

export default function SchedulePage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [sport, setSport] = useState<string>("all");

  useEffect(() => {
    api
      .listMatches()
      .then(setMatches)
      .finally(() => setLoading(false));
  }, []);

  const sports = useMemo(() => {
    const set = new Set(matches.map((m) => m.sport));
    return ["all", ...Array.from(set)];
  }, [matches]);

  const filtered = matches.filter((m) => sport === "all" || m.sport === sport);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black text-white">Schedule</h1>
      <p className="mt-2 text-slate-400">Every fixture, live and upcoming.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {sports.map((s) => (
          <button
            key={s}
            onClick={() => setSport(s)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold capitalize transition",
              sport === s
                ? "bg-brand-500 text-white"
                : "bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10"
            )}
          >
            {s !== "all" && <span className="mr-1">{sportEmoji(s)}</span>}
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card aspect-[4/3] animate-pulse bg-ink-700/40" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
}
