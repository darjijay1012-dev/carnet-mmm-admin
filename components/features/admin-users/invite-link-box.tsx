"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import toast from "react-hot-toast";

export function InviteLinkBox({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Invite link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy — select the link and copy it manually");
    }
  };

  return (
    <div className="flex items-stretch gap-2">
      <input
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
        className="flex-1 min-w-0 bg-surface-variant border border-divider rounded-input h-10 px-3 text-xs font-mono text-text-primary focus:outline-none focus:border-primary"
      />
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 border border-divider rounded-button px-3 text-sm font-medium text-text-primary hover:bg-surface-variant"
      >
        {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
