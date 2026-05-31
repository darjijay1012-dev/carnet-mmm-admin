"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";

import { tokenCookie } from "@/lib/api/cookies";

/**
 * Bounces unauthenticated visitors back to /login.
 * Pure client-side check (no JWT validation) — the axios 401 interceptor
 * handles expired tokens server-side.
 */
export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const token = tokenCookie.read();
    if (!token) {
      router.replace("/login");
      setAllowed(false);
      return;
    }
    setAllowed(true);
  }, [router]);

  if (allowed === null) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!allowed) return null;
  return <>{children}</>;
}
