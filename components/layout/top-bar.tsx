"use client";

import { usePathname } from "next/navigation";
import { Bell, Plus } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Good morning, Murtuza 👋",
  "/analytics": "Revenue Analytics",
  "/orders": "All Orders",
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
  "/dashboard": "Sunday, 17 May 2026 — Here's what's happening today.",
  "/analytics": "Performance overview for Huseni Stationery & Paper Mart",
  "/orders": "348 total orders · 7 pending action",
  "/delivery": "Live status of dispatched and in-transit orders",
  "/returns": "43 return requests · 12 pending review",
  "/products": "142 active products · 3 out of stock",
  "/categories": "8 categories · 24 sub-categories",
  "/inventory": "Real-time stock levels across all SKUs",
  "/customers": "892 registered customers · 340 active this month",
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

export function TopBar() {
  const pathname = usePathname();

  const getTitle = () => {
    if (pathname.startsWith("/orders/")) return "Order Detail";
    if (pathname.startsWith("/products/") && pathname !== "/products/new") return "Edit Product";
    return PAGE_TITLES[pathname] ?? "Admin Panel";
  };

  const getSubtitle = () => {
    if (pathname.startsWith("/orders/")) return "Placed Sunday, 17 May 2026";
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
        <button
          className="relative flex items-center justify-center rounded-input transition-colors"
          style={{ width: 40, height: 40, backgroundColor: "#EEEDF0", color: "#1A1A2E" }}
        >
          <Bell className="w-[18px] h-[18px]" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
        </button>
        <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 flex items-center gap-2 transition-colors flex-shrink-0">
          <Plus className="w-4 h-4" />
          New Order
        </button>
        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-white font-semibold text-xs">MV</span>
        </div>
      </div>
    </header>
  );
}
