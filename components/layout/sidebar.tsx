"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, BarChart3, ShoppingBag, Truck, RotateCcw,
  Package, Tag, Archive, Users, Star, MessageSquare,
  CreditCard, Banknote, Ticket, Bell, Image, MapPin,
  Settings, Shield, LogOut, TrendingUp, Zap, KeyRound, Boxes,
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

interface NavSection {
  label: string;
  items: NavItem[];
}

function buildNavSections(pendingOrders: number, unreadInbox: number, newBulk = 0): NavSection[] {
  return [
    {
      label: "Overview",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, requires: "dashboard:read", exact: true },
        { href: "/analytics", label: "Analytics", icon: BarChart3, requires: "analytics:read", exact: true },
      ],
    },
    {
      label: "Orders",
      items: [
        { href: "/orders", label: "All Orders", icon: ShoppingBag, requires: "orders:read", badge: pendingOrders },
        { href: "/bulk-orders", label: "Bulk Orders", icon: Boxes, requires: "orders:read", badge: newBulk },
        { href: "/delivery", label: "Delivery Tracking", icon: Truck, requires: "delivery:read", exact: true },
        { href: "/returns", label: "Returns & Refunds", icon: RotateCcw, requires: "returns:read", exact: true },
      ],
    },
    {
      label: "Catalogue",
      items: [
        { href: "/products", label: "Products", icon: Package, requires: "products:read" },
        { href: "/categories", label: "Categories", icon: Tag, requires: "categories:read", exact: true },
        { href: "/inventory", label: "Inventory", icon: Archive, requires: "inventory:read", exact: true },
      ],
    },
    {
      label: "Customers",
      items: [
        { href: "/customers", label: "Customer List", icon: Users, requires: "customers:read", exact: true },
        { href: "/reviews", label: "Feedback & Reviews", icon: Star, requires: "reviews:read", exact: true },
        { href: "/inbox", label: "Inbox & Queries", icon: MessageSquare, requires: "inbox:read", badge: unreadInbox, exact: true },
      ],
    },
    {
      label: "Marketing",
      items: [
        { href: "/coupons", label: "Coupons", icon: Ticket, requires: "coupons:read", exact: true },
        { href: "/notifications", label: "Push Notifications", icon: Bell, requires: "notifications:read", exact: true },
        { href: "/banners", label: "Banners & Offers", icon: Image, requires: "banners:read", exact: true },
        // Automation can push to every customer at once, so it is Super Admin
        // only — matched by requireSuperAdmin on /admin/automation/*.
        { href: "/automation", label: "Automation", icon: Zap, requires: SUPER_ADMIN_ONLY, exact: true },
      ],
    },
    {
      label: "Finance",
      items: [
        { href: "/payments", label: "Payments", icon: CreditCard, requires: "payments:read", exact: true },
        { href: "/cod", label: "COD Management", icon: Banknote, requires: "cod:read", exact: true },
        { href: "/analytics", label: "Revenue Reports", icon: TrendingUp, requires: "analytics:read", exact: true },
      ],
    },
    {
      label: "Settings",
      items: [
        { href: "/zones", label: "Delivery Zones", icon: MapPin, requires: "zones:read", exact: true },
        { href: "/settings", label: "Store Settings", icon: Settings, requires: "settings:read", exact: true },
        { href: "/admin-users", label: "Admin Users", icon: Shield, requires: SUPER_ADMIN_ONLY, exact: true },
      ],
    },
  ];
}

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

function NavItemComponent({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const isActive = item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 relative group",
        isActive
          ? "bg-white/10 text-accent"
          : "text-white/65 hover:text-white hover:bg-white/8"
      )}
    >
      {isActive && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-r-full bg-accent -ml-2" />
      )}
      <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-accent" : "text-current")} />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge && item.badge > 0 ? (
        <span className="text-[10px] font-bold rounded-pill px-1.5 py-0.5 min-w-[18px] text-center bg-accent text-text-primary">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar() {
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
  const sections = buildNavSections(pendingOrders, canInbox ? unread?.count ?? 0 : 0, canOrders ? newBulk?.count ?? 0 : 0)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => can(item.requires)),
    }))
    .filter((section) => section.items.length > 0);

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
    <aside className="w-[240px] flex-shrink-0 flex flex-col h-full overflow-hidden no-scrollbar bg-primary" style={{ boxShadow: "2px 0 8px rgb(0 0 0 / 0.08)" }}>
      <div className="px-4 py-5 flex-shrink-0 border-b border-white/10">
        {/* Wordmark only (no icon): "Carnet" white SemiBold + "MMM" gold Regular */}
        <span className="font-sans leading-none">
          <span className="font-semibold text-[20px] text-white">Carnet</span>
          <span className="font-normal text-[11px] text-accent">MMM</span>
        </span>
        <p className="text-[11px] mt-1 text-white/50">Admin Panel</p>
      </div>

      <nav className="flex-1 py-3 overflow-y-auto no-scrollbar">
        {sections.map((section) => (
          <div key={section.label} className="mb-1">
            <p className="text-[10px] uppercase tracking-widest font-medium px-5 py-2 text-white/35" style={{ letterSpacing: "0.08em" }}>
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItemComponent key={`${item.href}-${item.label}`} item={item} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 flex-shrink-0 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-primary-light">
            <span className="text-white font-semibold text-xs">{me?.initials ?? "—"}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-[13px] truncate leading-snug">{me?.name ?? "—"}</p>
            <p className="text-[11px] text-accent truncate">{me?.role ?? ""}</p>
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
