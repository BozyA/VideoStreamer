"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/account");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <div className="card h-48 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-black text-white">Account</h1>

      <div className="card mt-6 p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/20 text-xl font-black text-brand-300">
            {user.username.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <p className="text-lg font-bold text-white">{user.username}</p>
            <p className="text-sm text-slate-400">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <Info label="Plan" value={user.subscription_plan.toUpperCase()} />
          <Info label="Role" value={user.role} />
          <Info
            label="Member since"
            value={new Date(user.created_at).toLocaleDateString()}
          />
          <Info label="Status" value={user.is_active ? "Active" : "Disabled"} />
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/pricing" className="btn-primary">
            {user.subscription_plan === "premium" ? "Manage plan" : "Upgrade plan"}
          </Link>
          {user.role === "admin" && (
            <Link href="/admin" className="btn-ghost">
              Admin dashboard
            </Link>
          )}
          <button onClick={logout} className="btn-ghost">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-ink-800/60 p-4">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold text-white">{value}</dd>
    </div>
  );
}
