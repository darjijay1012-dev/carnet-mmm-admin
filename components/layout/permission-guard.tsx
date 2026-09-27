"use client";

import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";

import { NoAccess } from "@/components/shared/no-access";
import {
  SUPER_ADMIN_ONLY,
  firstAccessiblePath,
  routeAccessFor,
  useCan,
} from "@/lib/hooks/use-can";

function Spinner() {
  return (
    <div className="h-full w-full flex items-center justify-center py-24">
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

/**
 * Central page-level permission gate for everything under app/(admin).
 * Uses the ROUTE_ACCESS map in use-can.ts so individual pages don't need to
 * check permissions themselves. The backend still enforces every call.
 */
export function PermissionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { can, me, isLoading } = useCan();

  const access = routeAccessFor(pathname);
  const allowed = !access || !me || can(access.requires);
  const fallback = me ? firstAccessiblePath(me) : null;
  // An admin without dashboard access shouldn't land on a broken dashboard.
  const redirectTo =
    !allowed && access?.path === "/dashboard" && fallback && fallback !== pathname
      ? fallback
      : null;

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (isLoading) return <Spinner />;
  // /me failed for a non-auth reason: render the page and let the backend
  // decide (401s are already bounced to /login by the axios interceptor).
  if (allowed) return <>{children}</>;
  if (redirectTo) return <Spinner />;

  return (
    <NoAccess
      page={access?.label ?? "this page"}
      permission={access && access.requires !== SUPER_ADMIN_ONLY ? access.requires : null}
      fallbackHref={fallback && fallback !== pathname ? fallback : null}
    />
  );
}
