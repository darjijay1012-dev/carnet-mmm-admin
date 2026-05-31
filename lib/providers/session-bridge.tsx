"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";

import { setOnAdminSessionExpired } from "../api/client";
import { clearAdminSession } from "../api/cookies";

/**
 * Wires the axios 401 handler to the Next.js router so any expired token
 * bounces the admin back to /login. Mount this once near the root.
 */
export function SessionBridge({ children }: { children: ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    setOnAdminSessionExpired(() => {
      clearAdminSession();
      router.replace("/login");
    });
    return () => setOnAdminSessionExpired(null);
  }, [router]);
  return <>{children}</>;
}
