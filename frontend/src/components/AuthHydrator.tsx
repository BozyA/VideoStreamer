"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/store";

export function AuthHydrator() {
  const hydrate = useAuth((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  return null;
}
