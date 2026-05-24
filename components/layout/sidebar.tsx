"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, BarChart3, ShoppingBag, Truck, RotateCcw,
  Package, Tag, Archive, Users, Star, MessageSquare,
  CreditCard, Banknote, Ticket, Bell, Image, MapPin,
  Settings, Shield, LogOut, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
  exact?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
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
      { href: "/orders", label: "All Orders", icon: ShoppingBag, badge: 7 },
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
      { href: "/inbox", label: "Inbox & Queries", icon: MessageSquare, badge: 5, exact: true },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/coupons", label: "Coupons", icon: Ticket, exact: true },
      { href: "/notifications", label: "Push Notifications", icon: Bell, exact: true },
      { href: "/banners", label: "Banners & Offers", icon: Image, exact: true },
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
      { href: "/admin-users", label: "Admin Users", icon: Shield, exact: true },
    ],
  },
];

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
        <span
          className="text-[10px] font-bold rounded-pill px-1.5 py-0.5 min-w-[18px] text-center"
          style={{ backgroundColor: "#E8A020", color: "#1A1A2E" }}
        >
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar() {
  return (
    <aside
      className="w-[240px] flex-shrink-0 flex flex-col h-full overflow-y-auto"
      style={{ backgroundColor: "#1C2951", boxShadow: "2px 0 8px rgb(0 0 0 / 0.08)" }}
    >
      {/* Logo */}
      <div className="px-4 py-5 flex-shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "#E8A020" }}
          >
            <span className="font-bold text-lg leading-none" style={{ color: "#1A1A2E" }}>H</span>
          </div>
          <div>
            <p className="text-white font-semibold text-base leading-none">Huseni Hub</p>
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>Admin Panel</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.label} className="mb-1">
            <p
              className="text-[10px] uppercase tracking-widest font-medium px-5 py-2"
              style={{ color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}
            >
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

      {/* Admin User */}
      <div
        className="px-4 py-4 flex-shrink-0"
        style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "#2D4070" }}
          >
            <span className="text-white font-semibold text-xs">MV</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-[13px] truncate leading-snug">Murtuza Valikarimwala</p>
            <p className="text-[11px]" style={{ color: "#E8A020" }}>Super Admin</p>
          </div>
          <button className="hover:text-white transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-white/10" style={{ color: "rgba(255,255,255,0.5)" }}>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
