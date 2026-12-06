"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Package,
  AlertTriangle,
  RotateCcw,
  CreditCard,
  Send,
  Info,
  CheckCheck,
  Settings,
  LogOut,
  KeyRound,
  FilePlus2,
} from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { useAdminMe, useLogoutAdmin } from "@/lib/api/auth";
import { useCan } from "@/lib/hooks/use-can";
import {
  AdminFeedItem,
  AdminFeedType,
  useMarkAllFeedRead,
  useMarkFeedRead,
  useNotificationFeed,
  useNotificationFeedUnreadCount,
} from "@/lib/api/notifications";

import { NewBillModal } from "@/components/features/bulk-orders/new-bill-modal";

import { ChangePasswordModal } from "./change-password-modal";
import { TestModeButton } from "./test-mode";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Good morning, Murtuza 👋",
  "/analytics": "Revenue Analytics",
  "/orders": "All Orders",
  "/bulk-orders": "Bulk Orders",
  "/delivery": "Delivery Tracking",
  "/returns": "Returns & Refunds",
  "/products": "Products",
  "/products/new": "Add New Product",
  "/categories": "Categories",
  "/inventory": "Inventory",
  "/customers": "Customer List",
  "/reviews": "Feedback & Reviews",
  "/inbox": "Inbox & Queries",
  "/payments": "Payments & Transactions",
  "/cod": "COD Management",
  "/coupons": "Coupons",
  "/notifications": "Push Notifications",
  "/banners": "Banners & Offers",
  "/zones": "Delivery Zones",
  "/settings": "Store Settings",
  "/admin-users": "Admin Users",
};

const PAGE_SUBTITLES: Record<string, string> = {
  "/analytics": "Performance overview for Carnet MMM",
  "/orders": "Manage and track every order",
  "/bulk-orders": "Bulk requests from the app and bills you create: price, invoice, send and record payment",
  "/delivery": "Live status of dispatched and in-transit orders",
  "/returns": "Return requests and refunds",
  "/products": "Your full product catalogue",
  "/categories": "Organise your catalogue",
  "/inventory": "Real-time stock levels across all SKUs",
  "/customers": "Everyone who shops with Carnet MMM",
  "/reviews": "Reviews and ratings from verified buyers",
  "/inbox": "Customer queries and support messages",
  "/payments": "All payment transactions and settlements",
  "/cod": "Cash on delivery orders and collection status",
  "/coupons": "Discount codes and promotional offers",
  "/notifications": "Push alerts to customer app users",
  "/banners": "Homepage and category banners",
  "/zones": "Delivery zones, charges and availability",
  "/settings": "Store configuration and preferences",
  "/admin-users": "Manage admin access and permissions",
};

/** "Sunday, 17 May 2026" — computed client-side so it's always today. */
function useLiveDateLabel() {
  const [label, setLabel] = useState<string>("");
  useEffect(() => {
    const compute = () =>
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    setLabel(compute());
    // Roll over at midnight without a hard refresh.
    const id = setInterval(() => setLabel(compute()), 60_000);
    return () => clearInterval(id);
  }, []);
  return label;
}

const FEED_ICON: Record<AdminFeedType, React.ElementType> = {
  order: Package,
  low_stock: AlertTriangle,
  return: RotateCcw,
  payment: CreditCard,
  push: Send,
  system: Info,
};

const SEVERITY_COLOR: Record<AdminFeedItem["severity"], string> = {
  info: "#1C2951",
  success: "#2D9B4E",
  warning: "#F59E0B",
  error: "#E63946",
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

function NotificationBell() {
  const router = useRouter();
  const { can } = useCan();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const feed = useNotificationFeed({ limit: 15 });
  const unread = useNotificationFeedUnreadCount();
  const markRead = useMarkFeedRead();
  const markAll = useMarkAllFeedRead();

  const items = feed.data?.data ?? [];
  const unreadCount = unread.data?.count ?? 0;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onItemClick = (item: AdminFeedItem) => {
    if (!item.read) markRead.mutate(item.id);
    setOpen(false);
    if (item.link) router.push(item.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative flex items-center justify-center rounded-input transition-colors"
        style={{ width: 40, height: 40, backgroundColor: "#EEEDF0", color: "#1A1A2E" }}
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-error text-white text-[10px] font-bold rounded-full">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[360px] bg-surface rounded-modal shadow-lg border border-divider z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-divider">
            <p className="text-text-primary font-semibold text-sm">Notifications</p>
            {unreadCount > 0 && (
              <button
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
                className="text-xs text-accent-dark hover:text-accent font-medium flex items-center gap-1 disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {feed.isLoading ? (
              <p className="px-4 py-8 text-center text-text-tertiary text-sm">Loading…</p>
            ) : items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="w-6 h-6 text-text-tertiary mx-auto mb-2" />
                <p className="text-text-secondary text-sm">You&apos;re all caught up</p>
                <p className="text-text-tertiary text-xs mt-1">
                  New orders and stock alerts will show up here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const Icon = FEED_ICON[item.type] ?? Info;
                return (
                  <button
                    key={item.id}
                    onClick={() => onItemClick(item)}
                    className={`w-full text-left flex gap-3 px-4 py-3 border-b border-divider hover:bg-surface-variant/50 transition-colors ${
                      item.read ? "" : "bg-accent/5"
                    }`}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: `${SEVERITY_COLOR[item.severity]}1A` }}
                    >
                      <Icon className="w-4 h-4" style={{ color: SEVERITY_COLOR[item.severity] }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-text-primary text-[13px] font-medium leading-snug">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                      {item.message && (
                        <p className="text-text-secondary text-xs mt-0.5 leading-snug">{item.message}</p>
                      )}
                      <p className="text-text-tertiary text-[11px] mt-1">{timeAgo(item.createdAt)}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {can("notifications:read") && (
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-center text-xs font-medium text-accent-dark hover:bg-surface-variant border-t border-divider"
            >
              View push notification history →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** "Generate new bill": bulk bill for an existing or new customer. */
function NewBillButton() {
  const { can } = useCan();
  const [open, setOpen] = useState(false);
  if (!can("orders:write")) return null;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 bg-primary text-white font-medium text-sm rounded-button h-10 px-4 hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        <FilePlus2 className="w-4 h-4" /> Generate new bill
      </button>
      <NewBillModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ProfileMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data: me } = useAdminMe();
  const { can } = useCan();
  const logout = useLogoutAdmin();
  const [pwOpen, setPwOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onLogout = async () => {
    setOpen(false);
    try {
      await logout.mutateAsync();
      toast.success("Signed out");
    } catch {
      // best-effort
    } finally {
      router.replace("/login");
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0 hover:ring-2 hover:ring-accent/40 transition-all"
      >
        <span className="text-white font-semibold text-xs">{me?.initials ?? "—"}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-surface rounded-modal shadow-lg border border-divider z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-divider">
            <p className="text-text-primary font-semibold text-sm truncate">{me?.name ?? "—"}</p>
            <p className="text-text-tertiary text-xs truncate">{me?.email ?? ""}</p>
            <span className="inline-block mt-1.5 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-pill bg-accent-light text-accent-dark">
              {me?.role ?? ""}
            </span>
          </div>
          {can("settings:read") && (
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary hover:bg-surface-variant transition-colors"
            >
              <Settings className="w-4 h-4" /> Store Settings
            </Link>
          )}
          <button
            onClick={() => {
              setOpen(false);
              setPwOpen(true);
            }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary hover:bg-surface-variant transition-colors"
          >
            <KeyRound className="w-4 h-4" /> Change password
          </button>
          <button
            onClick={onLogout}
            disabled={logout.isPending}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-error hover:bg-error-surface transition-colors border-t border-divider disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" /> {logout.isPending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
  );
}

export function TopBar() {
  const pathname = usePathname();
  const liveDate = useLiveDateLabel();

  const getTitle = () => {
    if (pathname.startsWith("/orders/")) return "Order Detail";
    if (pathname.startsWith("/bulk-orders/")) return "Bulk Request";
    if (pathname.startsWith("/products/") && pathname !== "/products/new") return "Edit Product";
    return PAGE_TITLES[pathname] ?? "Admin Panel";
  };

  const getSubtitle = () => {
    if (pathname === "/dashboard") {
      return liveDate ? `${liveDate} — Here's what's happening today.` : "";
    }
    if (pathname.startsWith("/orders/")) return "Order details and timeline";
    if (pathname.startsWith("/bulk-orders/")) return "Quote, GST invoice, sending and payment for one customer";
    return PAGE_SUBTITLES[pathname] ?? "";
  };

  const title = getTitle();
  const subtitle = getSubtitle();

  return (
    <header className="bg-surface border-b border-divider h-16 px-6 flex items-center justify-between flex-shrink-0">
      <div className="flex-1 min-w-0">
        <div className="text-text-primary font-semibold" style={{ fontSize: 20, lineHeight: 1.2 }}>{title}</div>
        {subtitle && (
          <div className="text-text-secondary mt-0.5" style={{ fontSize: 12 }}>{subtitle}</div>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <SearchInput placeholder="Search orders, customers..." width="w-[280px]" />
        <NewBillButton />
        <TestModeButton />
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
  );
}
