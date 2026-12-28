"use client";

import { Home, Package } from "lucide-react";
import { useState } from "react";

import { HomeLook } from "@/components/features/app-look/home-look";
import { ProductLook } from "@/components/features/app-look/product-look";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { id: "home", label: "Home page", icon: Home },
  { id: "product", label: "Product page", icon: Package },
] as const;

/** Everything about how the app looks that the shop can choose. */
export default function AppLookPage() {
  const { can } = useCan();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("home");
  return (
    <div>
      <div role="tablist" aria-label="Which page of the app" className="flex gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "h-11 px-5 rounded-pill text-[15px] font-medium inline-flex items-center gap-2 transition-colors",
              tab === t.id ? "bg-primary text-white" : "bg-surface text-text-secondary shadow-card hover:text-text-primary",
            )}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "home" ? (
        <HomeLook canWrite={can("banners:write")} />
      ) : (
        <ProductLook canWrite={can("banners:write")} canEditProducts={can("products:write")} />
      )}
    </div>
  );
}
