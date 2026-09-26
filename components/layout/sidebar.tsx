"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard, BarChart3, ShoppingBag, Truck, RotateCcw,
  Package, Tag, Archive, Users, Star, MessageSquare,
  CreditCard, Banknote, Ticket, Bell, Image, MapPin,
  Settings, Shield, LogOut, TrendingUp, Zap,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAdminOrderCounts } from "@/lib/api/orders";
import { useInboxUnreadCount } from "@/lib/api/inbox";
import { useAdminMe, useLogoutAdmin } from "@/lib/api/auth";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
  exact?: boolean;
}

function buildNavSections(
  pendingOrders: number,
  unreadInbox: number,
  isSuperAdmin: boolean,
): {
  label: string;
  items: NavItem[];
}[] {
  return [
    {
      label: "Overview",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
        { href: "/analytics", label: "Analytics", icon: BarChart3, exact: true },
      ],
    },
    {
      label: "Orders",
      items: [
        { href: "/orders", label: "All Orders", icon: ShoppingBag, badge: pendingOrders },
        { href: "/delivery", label: "Delivery Tracking", icon: Truck, exact: true },
        { href: "/returns", label: "Returns & Refunds", icon: RotateCcw, exact: true },
      ],
    },
    {
      label: "Catalogue",
      items: [
        { href: "/products", label: "Products", icon: Package },
        { href: "/categories", label: "Categories", icon: Tag, exact: true },
        { href: "/inventory", label: "Inventory", icon: Archive, exact: true },
      ],
    },
    {
      label: "Customers",
      items: [
        { href: "/customers", label: "Customer List", icon: Users, exact: true },
        { href: "/reviews", label: "Feedback & Reviews", icon: Star, exact: true },
        { href: "/inbox", label: "Inbox & Queries", icon: MessageSquare, badge: unreadInbox, exact: true },
      ],
    },
    {
      label: "Marketing",
      items: [
        { href: "/coupons", label: "Coupons", icon: Ticket, exact: true },
        { href: "/notifications", label: "Push Notifications", icon: Bell, exact: true },
        { href: "/banners", label: "Banners & Offers", icon: Image, exact: true },
        // Automation can push to every customer at once, so it is Super Admin
        // only — matched by requireSuperAdmin on /admin/automation/*.
        ...(isSuperAdmin
          ? [{ href: "/automation", label: "Automation", icon: Zap, exact: true }]
          : []),
      ],
    },
    {
      label: "Finance",
      items: [
        { href: "/payments", label: "Payments", icon: CreditCard, exact: true },
        { href: "/cod", label: "COD Management", icon: Banknote, exact: true },
        { href: "/analytics", label: "Revenue Reports", icon: TrendingUp, exact: true },
      ],
    },
    {
      label: "Settings",
      items: [
        { href: "/zones", label: "Delivery Zones", icon: MapPin, exact: true },
        { href: "/settings", label: "Store Settings", icon: Settings, exact: true },
        ...(isSuperAdmin
          ? [{ href: "/admin-users", label: "Admin Users", icon: Shield, exact: true }]
          : []),
      ],
    },
  ];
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
  const { data: counts } = useAdminOrderCounts();
  const { data: unread } = useInboxUnreadCount();
  const { data: me } = useAdminMe();
  const logout = useLogoutAdmin();
  const pendingOrders = (counts?.Placed ?? 0) + (counts?.Confirmed ?? 0);
  const isSuperAdmin = me?.role === "Super Admin";
  const sections = buildNavSections(pendingOrders, unread?.count ?? 0, isSuperAdmin);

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
            <p className="text-[11px] text-accent">{me?.role ?? ""}</p>
          </div>
          <button
            onClick={onLogout}
            disabled={logout.isPending}
            className="hover:text-white transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-white/10 text-white/50 disabled:opacity-50"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
