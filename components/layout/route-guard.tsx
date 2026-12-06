"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";

import { refreshAdminSession } from "@/lib/api/client";
import { refreshCookie, tokenCookie } from "@/lib/api/cookies";

/**
 * Bounces visitors with no admin session back to /login.
 *
 * A missing access cookie alone is not "logged out": if the refresh token is
 * still there the session is renewed here first. Only a session the server
 * rejects, or no session at all, goes to /login. If the server can't be
 * reached the page renders and its requests show the error — the admin is not
 * signed out by a network blip.
 */
export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const deny = () => {
      if (cancelled) return;
      router.replace("/login");
      setAllowed(false);
    };

    if (tokenCookie.read()) {
      setAllowed(true);
      return;
    }
    if (!refreshCookie.read()) {
      deny();
      return;
    }
    refreshAdminSession().then((outcome) => {
      if (cancelled) return;
      if (outcome.kind === "rejected") deny();
      else setAllowed(true);
    });
    return () => {
      cancelled = true;
    };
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
