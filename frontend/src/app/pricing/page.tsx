"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/store";
import { cn } from "@/lib/utils";

const plans = [
  {
    id: "free",
    name: "Free",
    price: "KES 0",
    cadence: "forever",
    features: [
      "Free live events",
      "Live chat",
      "Match schedule & scores",
      "Ad-supported",
    ],
    cta: "Current plan",
    highlight: false,
  },
  {
    id: "basic",
    name: "Basic",
    price: "KES 299",
    cadence: "/month",
    features: [
      "Everything in Free",
      "Basic-tier live events",
      "Fewer ads",
      "DVR rewind",
    ],
    cta: "Get Basic",
    highlight: false,
  },
  {
    id: "premium",
    name: "Premium",
    price: "KES 999",
    cadence: "/month",
    features: [
      "Everything in Basic",
      "All premium events",
      "Ad-free 1080p",
      "Multi-language commentary",
      "Priority support",
    ],
    cta: "Get Premium",
    highlight: true,
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

  async function choose(planId: string) {
    if (planId === "free") return;
    if (!user) {
      router.push("/login?next=/pricing");
      return;
    }
    setBusy(planId);
    try {
      await api.subscribe(planId);
      await useAuth.getState().hydrate();
      router.push("/account");
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <h1 className="text-4xl font-black text-white">Plans for every fan</h1>
        <p className="mt-3 text-slate-400">
          Pay with M-Pesa or card. Cancel anytime. Big events also available as
          one-off pay-per-view.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = user?.subscription_plan === plan.id;
          return (
            <div
              key={plan.id}
              className={cn(
                "card relative flex flex-col p-7",
                plan.highlight && "border-brand-500/40 ring-1 ring-brand-500/30"
              )}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">{plan.price}</span>
                <span className="text-sm text-slate-500">{plan.cadence}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-300">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span className="mt-0.5 text-brand-400">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                disabled={isCurrent || busy === plan.id}
                onClick={() => choose(plan.id)}
                className={cn(
                  "mt-7 w-full py-3",
                  plan.highlight ? "btn-primary" : "btn-ghost",
                  isCurrent && "opacity-60"
                )}
              >
                {isCurrent
                  ? "Current plan"
                  : busy === plan.id
                    ? "Processing…"
                    : plan.cta}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
