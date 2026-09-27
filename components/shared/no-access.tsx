import Link from "next/link";
import { ShieldAlert } from "lucide-react";

interface NoAccessProps {
  /** Page name, e.g. "Orders". */
  page: string;
  /** Permission key needed, or null for Super-Admin-only pages. */
  permission: string | null;
  /** Somewhere the admin can go instead. */
  fallbackHref?: string | null;
}

export function NoAccess({ page, permission, fallbackHref }: NoAccessProps) {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="bg-surface rounded-card shadow-card border border-divider max-w-md w-full p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-error-surface flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6 text-error" />
        </div>
        <h2 className="text-text-primary font-semibold text-lg">
          You don&apos;t have access to {page}
        </h2>
        <p className="text-text-secondary text-sm mt-2 leading-relaxed">
          {permission ? (
            <>
              Ask a Super Admin to grant{" "}
              <code className="px-1.5 py-0.5 rounded bg-surface-variant text-text-primary text-[12px] font-mono">
                {permission}
              </code>
              .
            </>
          ) : (
            <>This page is available to Super Admins only.</>
          )}
        </p>
        {fallbackHref && (
          <Link
            href={fallbackHref}
            className="inline-flex items-center justify-center mt-6 px-5 h-10 rounded-button bg-accent hover:bg-accent-dark text-primary text-sm font-semibold transition-colors"
          >
            Go to an allowed page
          </Link>
        )}
      </div>
    </div>
  );
}
