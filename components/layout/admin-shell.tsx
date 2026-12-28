"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { MustChangePasswordBanner } from "@/components/layout/must-change-password-banner";
import { PermissionGuard } from "@/components/layout/permission-guard";
import { Sidebar } from "@/components/layout/sidebar";
import { TestModeBanner } from "@/components/layout/test-mode";
import { TopBar } from "@/components/layout/top-bar";

/**
 * Menu beside the page. Below `lg` (phones, small tablets) the menu is a drawer
 * opened from the top bar, so the page gets the whole width.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="flex h-dvh overflow-hidden">
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden />
      )}
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar onOpenMenu={() => setMenuOpen(true)} />
        <TestModeBanner />
        <MustChangePasswordBanner />
        <main className="flex-1 overflow-auto bg-background p-4 lg:p-6">
          <PermissionGuard>{children}</PermissionGuard>
        </main>
      </div>
    </div>
  );
}
