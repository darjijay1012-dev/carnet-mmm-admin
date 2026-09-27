"use client";

import { useEffect, useState } from "react";
import { KeyRound, X } from "lucide-react";

import { useAdminMe } from "@/lib/api/auth";

import { ChangePasswordModal } from "./change-password-modal";

const dismissKey = (id: string) => `carnet-admin:pw-banner-dismissed:${id}`;

/**
 * Soft prompt (not a hard block) shown while the admin is still on a password
 * someone else chose — e.g. right after accepting an invite or an admin reset.
 * Dismissal lasts for the browser session.
 */
export function MustChangePasswordBanner() {
  const { data: me } = useAdminMe();
  const [dismissed, setDismissed] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!me?.id) return;
    let wasDismissed = false;
    try {
      wasDismissed = sessionStorage.getItem(dismissKey(me.id)) === "1";
    } catch {
      // storage unavailable — just show the banner
    }
    setDismissed(wasDismissed);
  }, [me?.id]);

  const dismiss = () => {
    setDismissed(true);
    if (!me?.id) return;
    try {
      sessionStorage.setItem(dismissKey(me.id), "1");
    } catch {
      // ignore
    }
  };

  const show = !!me?.mustChangePassword && !dismissed;

  return (
    <>
      {show && (
      <div className="flex items-center gap-3 px-6 py-2.5 bg-warning-surface border-b border-warning/30 flex-shrink-0">
        <KeyRound className="w-4 h-4 text-warning flex-shrink-0" />
        <p className="flex-1 text-[13px] text-text-primary">
          You&apos;re using a temporary password. Set your own password to secure your account.
        </p>
        <button
          onClick={() => setModalOpen(true)}
          className="px-3 h-8 rounded-button bg-accent hover:bg-accent-dark text-primary text-xs font-semibold transition-colors"
        >
          Set password
        </button>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="p-1 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-surface-variant transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      )}
      <ChangePasswordModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
