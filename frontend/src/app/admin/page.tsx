"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/store";
import type { AnalyticsOverview, Match, StreamKey } from "@/lib/types";
import { compactNumber, sportEmoji } from "@/lib/utils";

export default function AdminPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [stats, setStats] = useState<AnalyticsOverview | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [streamKey, setStreamKey] = useState<StreamKey | null>(null);

  const refresh = useCallback(async () => {
    const [s, m] = await Promise.all([api.adminAnalytics(), api.listMatches()]);
    setStats(s);
    setMatches(m);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.replace("/login?next=/admin");
      return;
    }
    refresh();
  }, [user, loading, router, refresh]);

  if (loading || !user || user.role !== "admin") {
    return <div className="mx-auto max-w-6xl px-4 py-20"><div className="card h-40 animate-pulse" /></div>;
  }

  async function goLive(id: number) {
    await api.adminGoLive(id);
    refresh();
  }
  async function end(id: number) {
    await api.adminEnd(id);
    refresh();
  }
  async function showKey(id: number) {
    setStreamKey(await api.adminStreamKey(id));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black text-white">Admin dashboard</h1>
      <p className="mt-1 text-slate-400">Stream control, revenue and viewer analytics.</p>

      {/* Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total users" value={stats ? compactNumber(stats.total_users) : "—"} />
        <Stat label="Active subs" value={stats ? compactNumber(stats.active_subscriptions) : "—"} />
        <Stat label="Live now" value={stats ? String(stats.live_matches) : "—"} accent />
        <Stat
          label="Revenue (KES)"
          value={stats ? compactNumber(stats.revenue_total) : "—"}
        />
      </div>

      <CreateMatch onCreated={refresh} />

      {/* Stream key modal */}
      {streamKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setStreamKey(null)}
        >
          <div
            className="card w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">Broadcaster stream details</h3>
            <p className="mt-1 text-sm text-slate-400">
              Point OBS / your encoder here. The match flips to live automatically
              when the stream starts.
            </p>
            <Field label="RTMP server" value={streamKey.rtmp_ingest_url} />
            <Field label="Stream key" value={streamKey.stream_key} />
            <Field label="Publish URL" value={streamKey.publish_url} />
            <Field label="HLS playback" value={streamKey.playback_url} />
            <button onClick={() => setStreamKey(null)} className="btn-ghost mt-5 w-full">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Matches table */}
      <div className="card mt-8 overflow-hidden">
        <div className="border-b border-white/5 px-5 py-4">
          <h2 className="font-bold text-white">Matches</h2>
        </div>
        <div className="divide-y divide-white/5">
          {matches.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span>{sportEmoji(m.sport)}</span>
                  <span className="truncate font-semibold text-white">{m.title}</span>
                  <StatusPill status={m.status} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {m.competition} · {m.access_tier.toUpperCase()}
                  {m.access_tier === "ppv" && ` · KES ${m.ppv_price}`}
                  {m.status === "live" && ` · 👁 ${compactNumber(m.viewer_count)}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => showKey(m.id)} className="btn-ghost px-3 py-1.5 text-xs">
                  Stream key
                </button>
                {m.status !== "live" ? (
                  <button
                    onClick={() => goLive(m.id)}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Go live
                  </button>
                ) : (
                  <button
                    onClick={() => end(m.id)}
                    className="btn px-3 py-1.5 text-xs bg-red-600/90 text-white hover:bg-red-500"
                  >
                    End stream
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card p-5">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-black ${accent ? "text-brand-400" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    live: "bg-red-600 text-white",
    scheduled: "bg-white/10 text-slate-300",
    ended: "bg-ink-600 text-slate-400",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${map[status]}`}>
      {status}
    </span>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <code className="mt-1 block overflow-x-auto rounded-lg bg-ink-900 px-3 py-2 text-sm text-brand-300">
        {value}
      </code>
    </div>
  );
}

function CreateMatch({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    sport: "football",
    competition: "",
    home_team: "",
    away_team: "",
    access_tier: "free",
    ppv_price: 0,
    start_time: "",
  });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.adminCreateMatch({
        ...form,
        ppv_price: Number(form.ppv_price),
        start_time: form.start_time
          ? new Date(form.start_time).toISOString()
          : new Date().toISOString(),
      } as Partial<Match>);
      setOpen(false);
      setForm({
        title: "",
        sport: "football",
        competition: "",
        home_team: "",
        away_team: "",
        access_tier: "free",
        ppv_price: 0,
        start_time: "",
      });
      onCreated();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8">
      <button onClick={() => setOpen((o) => !o)} className="btn-primary">
        {open ? "Cancel" : "+ New match"}
      </button>
      {open && (
        <form onSubmit={submit} className="card mt-4 grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} required />
          <Input label="Competition" value={form.competition} onChange={(v) => setForm({ ...form, competition: v })} />
          <Input label="Home team" value={form.home_team} onChange={(v) => setForm({ ...form, home_team: v })} />
          <Input label="Away team" value={form.away_team} onChange={(v) => setForm({ ...form, away_team: v })} />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Sport</label>
            <select
              value={form.sport}
              onChange={(e) => setForm({ ...form, sport: e.target.value })}
              className="input"
            >
              {["football", "boxing", "basketball", "motorsport", "tennis", "cricket", "rugby"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Access tier</label>
            <select
              value={form.access_tier}
              onChange={(e) => setForm({ ...form, access_tier: e.target.value })}
              className="input"
            >
              {["free", "basic", "premium", "ppv"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          {form.access_tier === "ppv" && (
            <Input
              label="PPV price (KES)"
              type="number"
              value={String(form.ppv_price)}
              onChange={(v) => setForm({ ...form, ppv_price: Number(v) })}
            />
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Start time</label>
            <input
              type="datetime-local"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? "Creating…" : "Create match"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-300">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input"
      />
    </div>
  );
}
