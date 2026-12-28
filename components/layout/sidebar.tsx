"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Home, BarChart3, ShoppingBag, Truck, RotateCcw,
  Package, Tag, Archive, Users, Star, MessageSquare,
  CreditCard, Banknote, Ticket, Bell, ChevronDown, IndianRupee, MapPin, Palette,
  Settings, Shield, LogOut, Megaphone, Store, Zap, KeyRound, Boxes,
} from "lucide-react";
import toast from "react-hot-toast";

import { get } from "@/lib/api/client";
import { useLogoutAdmin } from "@/lib/api/auth";
import { useBulkOrdersNewCount } from "@/lib/api/bulk-orders";
import { SUPER_ADMIN_ONLY, RouteRequirement, useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";

import { ChangePasswordModal } from "./change-password-modal";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  /** Permission (or Super-Admin-only) needed to see the item. */
  requires: RouteRequirement;
  badge?: number;
  exact?: boolean;
}

interface NavGroup {
  label: string;
  icon: React.ElementType;
  items: NavItem[];
}

/**
 * The person using this runs a shop: what is needed every day is always in
 * view, in plain words, and the rest is one tap away in a closed group.
 */
function everyDay(pendingOrders: number, unreadInbox: number, newBulk: number): NavItem[] {
  return [
    { href: "/dashboard", label: "Home", icon: Home, requires: "dashboard:read", exact: true },
    { href: "/orders", label: "Orders", icon: ShoppingBag, requires: "orders:read", badge: pendingOrders },
    { href: "/bulk-orders", label: "Bulk orders & bills", icon: Boxes, requires: "orders:read", badge: newBulk },
    { href: "/returns", label: "Returns", icon: RotateCcw, requires: "returns:read", exact: true },
    { href: "/products", label: "Products", icon: Package, requires: "products:read" },
    { href: "/inventory", label: "Stock", icon: Archive, requires: "inventory:read", exact: true },
    { href: "/inbox", label: "Customer messages", icon: MessageSquare, requires: "inbox:read", badge: unreadInbox, exact: true },
  ];
}

const GROUPS: NavGroup[] = [
  {
    label: "Money",
    icon: IndianRupee,
    items: [
      { href: "/payments", label: "Payments", icon: CreditCard, requires: "payments:read", exact: true },
      { href: "/cod", label: "Cash on delivery", icon: Banknote, requires: "cod:read", exact: true },
      { href: "/analytics", label: "Sales report", icon: BarChart3, requires: "analytics:read", exact: true },
    ],
  },
  {
    label: "Delivery",
    icon: Truck,
    items: [
      { href: "/delivery", label: "Parcels", icon: Truck, requires: "delivery:read", exact: true },
      { href: "/zones", label: "Delivery areas", icon: MapPin, requires: "zones:read", exact: true },
    ],
  },
  {
    label: "Customers",
    icon: Users,
    items: [
      { href: "/customers", label: "Customer list", icon: Users, requires: "customers:read", exact: true },
      { href: "/reviews", label: "Reviews", icon: Star, requires: "reviews:read", exact: true },
    ],
  },
  {
    label: "Offers",
    icon: Megaphone,
    items: [
      { href: "/coupons", label: "Coupons", icon: Ticket, requires: "coupons:read", exact: true },
      { href: "/banners", label: "App look", icon: Palette, requires: "banners:read", exact: true },
      { href: "/notifications", label: "Send a message", icon: Bell, requires: "notifications:read", exact: true },
      // Can message every customer at once, so it is Super Admin only, matched
      // by requireSuperAdmin on /admin/automation/*.
      { href: "/automation", label: "Automatic messages", icon: Zap, requires: SUPER_ADMIN_ONLY, exact: true },
    ],
  },
  {
    label: "Shop setup",
    icon: Store,
    items: [
      { href: "/categories", label: "Categories", icon: Tag, requires: "categories:read", exact: true },
      { href: "/settings", label: "Shop settings", icon: Settings, requires: "settings:read", exact: true },
      { href: "/admin-users", label: "Staff logins", icon: Shield, requires: SUPER_ADMIN_ONLY, exact: true },
    ],
  },
];

/*
 * Badge queries share their cache keys with useAdminOrderCounts (lib/api/orders)
 * and useInboxUnreadCount (lib/api/inbox), but are declared here so they can be
 * gated with `enabled` — those endpoints 403 for admins without the read perm.
 */
function useSidebarOrderCounts(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "orders", "counts"],
    queryFn: () => get<Record<string, number>>("/admin/orders/counts"),
    refetchInterval: 60_000,
    enabled,
  });
}

function useSidebarInboxUnread(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "inbox", "unread-count"],
    queryFn: () => get<{ count: number }>("/admin/inbox/unread-count"),
    refetchInterval: 30_000,
    enabled,
  });
}

const isHere = (item: NavItem, pathname: string) =>
  pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));

function NavLink({ item, inGroup, onNavigate }: { item: NavItem; inGroup?: boolean; onNavigate: () => void }) {
  const active = isHere(item, usePathname());
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 mx-2 px-3 min-h-11 rounded-lg text-[15px] font-medium transition-colors relative",
        inGroup && "pl-11 min-h-10 text-sm",
        active ? "bg-white/10 text-accent" : "text-white/80 hover:text-white hover:bg-white/8",
      )}
    >
      {!inGroup && <Icon className="w-[18px] h-[18px] flex-shrink-0" />}
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge && item.badge > 0 ? (
        <span className="text-xs font-bold rounded-pill px-1.5 py-0.5 min-w-[20px] text-center bg-accent text-text-primary">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

function NavGroupBlock({ group, onNavigate }: { group: NavGroup; onNavigate: () => void }) {
  const pathname = usePathname();
  const inside = group.items.some((i) => isHere(i, pathname));
  const [open, setOpen] = useState(inside);
  // Arriving on one of its pages some other way shows where you are.
  useEffect(() => {
    if (inside) setOpen(true);
  }, [inside]);
  const Icon = group.icon;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-[calc(100%-16px)] flex items-center gap-3 mx-2 px-3 min-h-11 rounded-lg text-[15px] font-medium text-white/80 hover:text-white hover:bg-white/8 transition-colors"
      >
        <Icon className="w-[18px] h-[18px] flex-shrink-0" />
        <span className="flex-1 text-left truncate">{group.label}</span>
        <ChevronDown className={cn("w-4 h-4 text-white/50 transition-transform", open && "rotate-180")} />
      </button>
      {open && group.items.map((item) => <NavLink key={item.href} item={item} inGroup onNavigate={onNavigate} />)}
    </div>
  );
}

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const router = useRouter();
  const { can, me } = useCan();
  const canOrders = can("orders:read");
  const canInbox = can("inbox:read");
  const { data: counts } = useSidebarOrderCounts(canOrders);
  const { data: unread } = useSidebarInboxUnread(canInbox);
  const { data: newBulk } = useBulkOrdersNewCount(canOrders);
  const logout = useLogoutAdmin();
  const [pwOpen, setPwOpen] = useState(false);
  const pendingOrders = canOrders ? (counts?.Placed ?? 0) + (counts?.Confirmed ?? 0) : 0;
  // Until /me resolves we show nothing rather than flashing forbidden items.
  const daily = everyDay(
    pendingOrders,
    canInbox ? unread?.count ?? 0 : 0,
    canOrders ? newBulk?.count ?? 0 : 0,
  ).filter((item) => can(item.requires));
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => can(item.requires)) })).filter(
    (g) => g.items.length > 0,
  );

  const onLogout = async () => {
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
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-[270px] flex flex-col overflow-hidden bg-primary shadow-sidebar transition-[transform,visibility] duration-200",
        "lg:static lg:z-auto lg:w-[240px] lg:h-full lg:flex-shrink-0 lg:translate-x-0 lg:visible",
        open ? "translate-x-0" : "-translate-x-full invisible",
      )}
    >
      <div className="px-4 py-5 flex-shrink-0 border-b border-white/10">
        {/* Wordmark only (no icon): "Carnet" white SemiBold + "MMM" gold Regular */}
        <span className="font-sans leading-none">
          <span className="font-semibold text-[20px] text-white">Carnet</span>
          <span className="font-normal text-xs text-accent">MMM</span>
        </span>
        <p className="text-xs mt-1 text-white/50">Shop admin</p>
      </div>

      <nav className="flex-1 py-3 overflow-y-auto no-scrollbar">
        <div className="space-y-0.5">
          {daily.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} />
          ))}
        </div>
        {groups.length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/10 space-y-0.5">
            {groups.map((g) => (
              <NavGroupBlock key={g.label} group={g} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </nav>

      <div className="px-4 py-4 flex-shrink-0 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-primary-light">
            <span className="text-white font-semibold text-xs">{me?.initials ?? "—"}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-[13px] truncate leading-snug">{me?.name ?? "—"}</p>
            <p className="text-xs text-accent truncate">{me?.role ?? ""}</p>
          </div>
          <button
            onClick={() => setPwOpen(true)}
            className="hover:text-white transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-white/10 text-white/50"
            title="Change password"
            aria-label="Change password"
          >
            <KeyRound className="w-4 h-4" />
          </button>
          <button
            onClick={onLogout}
            disabled={logout.isPending}
            className="hover:text-white transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-white/10 text-white/50 disabled:opacity-50"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </aside>
  );
}
