"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/store";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/schedule", label: "Schedule" },
  { href: "/pricing", label: "Pricing" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-ink-900/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-lg font-black text-white shadow-lg shadow-brand-500/30">
              S
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Sports<span className="text-brand-400">Live</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  pathname === l.href
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === "admin" && (
            <Link href="/admin" className="hidden text-sm font-medium text-amber-300 hover:text-amber-200 sm:block">
              Admin
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-1.5 ring-1 ring-white/10"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-brand-300">
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden text-sm font-medium text-white sm:block">
                  {user.username}
                </span>
                <span className="hidden rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-300 sm:block">
                  {user.subscription_plan}
                </span>
              </Link>
              <button onClick={logout} className="text-sm text-slate-400 hover:text-white">
                Sign out
              </button>
            </div>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-slate-300 hover:text-white">
                Log in
              </Link>
              <Link href="/register" className="btn-primary">
                Sign up free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
