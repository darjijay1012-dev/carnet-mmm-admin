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
  FlaskConical,
  Menu,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";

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
import { TestModeModal } from "./test-mode";

/** What each page is called, and in a few words what it is for. */
const PAGES: Record<string, [title: string, about: string]> = {
  "/analytics": ["Sales report", "How much you sold, and what sells best"],
  "/orders": ["Orders", "Confirm, pack and send what customers bought"],
  "/bulk-orders": ["Bulk orders & bills", "Large orders, and bills you make yourself"],
  "/delivery": ["Parcels", "Where each parcel is"],
  "/returns": ["Returns", "Items customers want to send back"],
  "/products": ["Products", "Everything you sell in the app"],
  "/products/new": ["Add a product", ""],
  "/categories": ["Categories", "The shelves of your shop in the app"],
  "/inventory": ["Stock", "How many of each item you have"],
  "/customers": ["Customers", "Everyone who has an account"],
  "/reviews": ["Reviews", "What buyers say about your products"],
  "/inbox": ["Customer messages", "Questions from customers"],
  "/payments": ["Payments", "Money paid for orders"],
  "/cod": ["Cash on delivery", "Cash to collect, and cash you have"],
  "/coupons": ["Coupons", "Codes that give a discount"],
  "/notifications": ["Send a message", "It pops up on customers' phones"],
  "/banners": ["App look", "How the app's home page and product page look"],
  "/automation": ["Automatic messages", "Sent by themselves, without you doing anything"],
  "/zones": ["Delivery areas", "Where you deliver and what it costs"],
  "/settings": ["Shop settings", "Your shop's details, payments, delivery and tax"],
  "/admin-users": ["Staff logins", "Who can use this admin, and what they may do"],
};

/** "Good evening, Murtuza": by the clock and by who is signed in. */
function greeting(name: string | undefined): string {
  const h = new Date().getHours();
  const time = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const first = name?.trim().split(/\s+/)[0];
  return first && !/^(super|admin)$/i.test(first) ? `${time}, ${first}` : time;
}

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
        className="relative w-11 h-11 flex items-center justify-center rounded-input bg-surface-variant text-text-primary"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-error text-white text-[10px] font-bold rounded-full">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(360px,calc(100vw-24px))] bg-surface rounded-modal shadow-lg border border-divider z-50 overflow-hidden">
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
                      <p className="text-text-tertiary text-xs mt-1">{timeAgo(item.createdAt)}</p>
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
              See messages you sent →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** Finds an order by its number, or by the customer's name, phone or town. */
function OrderSearch() {
  const router = useRouter();
  const { can } = useCan();
  const [text, setText] = useState("");
  if (!can("orders:read")) return null;
  return (
    <form
      role="search"
      className="relative hidden md:block w-52 xl:w-[280px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        router.push(`/orders?search=${encodeURIComponent(text.trim())}`);
        setText("");
      }}
    >
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary w-4 h-4 pointer-events-none" />
      <input
        type="search"
        aria-label="Find an order"
        placeholder="Find an order or customer"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="bg-surface-variant border border-divider rounded-input h-11 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full"
      />
    </form>
  );
}

/** Makes a bill for an existing or new customer. */
function NewBillButton() {
  const { can } = useCan();
  const [open, setOpen] = useState(false);
  if (!can("orders:write")) return null;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Make a bill"
        className="inline-flex items-center justify-center gap-1.5 bg-primary text-white font-medium text-sm rounded-button h-11 min-w-11 px-3 sm:px-4 hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        <FilePlus2 className="w-4 h-4" /> <span className="hidden sm:inline">Make a bill</span>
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
  const [testOpen, setTestOpen] = useState(false);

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
        className="w-11 h-11 bg-primary rounded-full flex items-center justify-center flex-shrink-0 hover:ring-2 hover:ring-accent/40 transition-all"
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
              <Settings className="w-4 h-4" /> Shop settings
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
          {can("settings:read") && (
            <button
              onClick={() => {
                setOpen(false);
                setTestOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary hover:bg-surface-variant transition-colors"
            >
              <FlaskConical className="w-4 h-4" /> Test mode (for the developer)
            </button>
          )}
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
      <TestModeModal open={testOpen} onClose={() => setTestOpen(false)} />
    </div>
  );
}

export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const liveDate = useLiveDateLabel();
  const { data: me } = useAdminMe();

  const [title, about] =
    pathname === "/dashboard"
      ? // The date is worked out in the browser; the greeting waits with it.
        [liveDate ? greeting(me?.name) : "Home", liveDate]
      : pathname.startsWith("/orders/")
        ? ["Order", ""]
        : pathname.startsWith("/bulk-orders/")
          ? ["Bulk order", ""]
          : pathname.startsWith("/products/") && pathname !== "/products/new"
            ? ["Edit product", ""]
            : (PAGES[pathname] ?? ["Shop admin", ""]);

  return (
    <header className="bg-surface border-b border-divider h-16 px-3 lg:px-6 flex items-center gap-3 flex-shrink-0">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open the menu"
        className="lg:hidden w-11 h-11 -mr-1 flex items-center justify-center rounded-input text-text-primary hover:bg-surface-variant flex-shrink-0"
      >
        <Menu className="w-6 h-6" />
      </button>
      <div className="flex-1 min-w-0">
        <div className="text-text-primary font-semibold text-lg lg:text-xl leading-tight truncate">{title}</div>
        {about && <div className="text-text-secondary text-xs mt-0.5 truncate hidden sm:block">{about}</div>}
      </div>
      <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
        <OrderSearch />
        <NewBillButton />
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
  );
}
