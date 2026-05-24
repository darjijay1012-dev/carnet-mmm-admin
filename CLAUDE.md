# CLAUDE.md — Huseni Hub Admin Panel
## Master Instruction File for Claude Code
### Read this ENTIRE file before writing a single line of code.

---

## PROJECT IDENTITY

- **Project:** Huseni Hub Admin Panel
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Purpose:** Web admin dashboard for Huseni Stationery & Paper Mart, Godhra, Gujarat
- **Owner:** Murtuza Valikarimwala (Super Admin)
- **Companion:** Huseni Hub Flutter mobile app (customer-facing)
- **Design Reference:** Claude Design — `Huseni Hub Admin.html`
- **Phase:** Static UI only — no real API calls, no real Firebase. All data is mock/static.

---

## ABSOLUTE RULES — NEVER BREAK THESE

### Typography
- **Poppins is the ONLY font** — imported via `next/font/google`
- **No italic. Ever.** Remove italic variant from font config. Never use `italic` class.
- No system fonts. No `font-sans` fallback usage. Only Poppins.

### Colors
- **Never inline hex codes** in JSX/TSX. Always use Tailwind tokens (e.g. `bg-primary`, `text-accent`).
- **Page background is always `bg-background`** (#F5F3EF). Never `bg-white` at page level.
- Cards: always `bg-surface` (white). Inputs: `bg-surface-variant`.

### HTTP / Data
- **No Axios.** Use native `fetch()` with async/await.
- **No real API calls right now.** All screens use static mock data defined in `lib/mock/` files.
- No `any` TypeScript types. Proper interfaces for everything.

### Components
- **No deprecated React patterns.** Use functional components + hooks only.
- **Server Components by default.** Only add `"use client"` when interactivity is needed.
- Reusable components go in `components/shared/` or `components/ui/`.
- Never repeat table/card/chip markup — always extract to shared components.

### Dates & Currency
- Dates: `DD MMM YYYY` format (e.g. `17 May 2026`). Never MM/DD/YYYY.
- Currency: ₹ with Indian number system (`1,00,000` not `100,000`). Use `lib/utils/currency.ts`.

---

## DESIGN SYSTEM TOKENS

These are defined in `tailwind.config.ts`. Always use the token name, never the raw hex.

### Colors
| Token | Hex | Usage |
|---|---|---|
| `primary` | #1C2951 | Sidebar bg, active nav, headings |
| `primary-light` | #2D4070 | Sidebar hover |
| `primary-surface` | #EBF0FF | Light navy tints |
| `accent` | #E8A020 | All primary buttons, active states |
| `accent-light` | #FFF3D6 | Accent chip backgrounds |
| `accent-dark` | #C47E10 | Button hover/pressed |
| `background` | #F5F3EF | Page background — NEVER pure white |
| `surface` | #FFFFFF | Cards, modals, table rows |
| `surface-variant` | #EEEDF0 | Inputs, alt table rows, skeletons |
| `text-primary` | #1A1A2E | Headings, primary table text |
| `text-secondary` | #4F5369 | Subtitles, secondary table text |
| `text-tertiary` | #9298A8 | Placeholders, captions |
| `success` | #2D9B4E | Delivered status |
| `success-surface` | #E8F5EE | Success chip bg |
| `warning` | #F59E0B | Pending status |
| `warning-surface` | #FFF8E6 | Warning chip bg |
| `error` | #E63946 | Cancelled, delete actions |
| `error-surface` | #FDECEE | Error chip bg |
| `divider` | #E8E9ED | Borders, separators |

### Border Radius (use `rounded-{token}` in Tailwind)
| Token | Value | Use |
|---|---|---|
| `card` | 12px | All cards |
| `button` | 12px | All buttons |
| `input` | 10px | All inputs |
| `modal` | 20px | Modals, dialogs |
| `pill` | 100px | Status chips |

### Layout Constants
```
Sidebar:        240px fixed left
Top bar:        64px height
Content padding: 24px
Card radius:    12px
Button height:  44px (standard) / 52px (primary CTA)
Table row:      52px height
```

---

## STATUS CHIP COLORS

Always use the `<StatusChip status="..." />` component from `components/shared/status-chip.tsx`.

| Status | Chip bg | Text |
|---|---|---|
| Placed | #EBF0FF | #1C2951 |
| Confirmed | #FFF8E6 | #C47E10 |
| Packed | #FFF3D6 | #E8A020 |
| Dispatched | #2D4070 | #FFFFFF |
| Out for Delivery | #FFF0E6 | #E8650A |
| Delivered | #E8F5EE | #2D9B4E |
| Cancelled | #FDECEE | #E63946 |
| Return Requested | #F5F0FF | #7B2FBE |

---

## COMPONENT STANDARDS

### Cards
```tsx
<div className="bg-surface rounded-card shadow-sm p-6">
```

### Primary Button (Gold CTA)
```tsx
<button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 transition-colors">
  Label
</button>
```

### Secondary Button (Navy outline)
```tsx
<button className="border border-primary text-primary font-medium text-sm rounded-button h-11 px-4 hover:bg-primary-surface transition-colors">
  Label
</button>
```

### Danger Button (Red)
```tsx
<button className="bg-error hover:bg-red-700 text-white font-semibold text-sm rounded-button h-11 px-4 transition-colors">
  Delete
</button>
```

### Input Field
```tsx
<input className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal" />
```

### Table (always use `components/shared/data-table.tsx` wrapper)
- Header: `bg-surface-variant text-text-secondary font-medium text-xs uppercase tracking-wider`
- Row: `border-b border-divider hover:bg-surface-variant/50`
- Row height: `h-[52px]`

### KPI Card
```tsx
<div className="bg-surface rounded-card shadow-sm p-5 flex items-start justify-between h-[120px]">
  <div>
    <p className="text-text-secondary text-[13px]">Label</p>
    <p className="text-text-primary font-semibold text-4xl mt-1">Value</p>
    <p className="text-xs mt-1 text-success">↑ Trend</p>
  </div>
  <div className="text-accent text-[32px]"><Icon /></div>
</div>
```

---

## SIDEBAR STRUCTURE

```
HUSENI HUB logo (gold H icon + white wordmark)

─── OVERVIEW ───
  Dashboard
  Analytics

─── ORDERS ───
  All Orders         [badge: pending count]
  Delivery Tracking
  Returns & Refunds

─── CATALOGUE ───
  Products
  Categories
  Inventory

─── CUSTOMERS ───
  Customer List
  Feedback & Reviews
  Inbox & Queries    [badge: unread count]

─── MARKETING ───
  Coupons
  Push Notifications
  Banners & Offers

─── FINANCE ───
  Payments
  COD Management
  Revenue Reports

─── SETTINGS ───
  Delivery Zones
  Store Settings
  Admin Users

──────────────────
[MV avatar] Murtuza Valikarimwala
             Super Admin
             [Logout icon]
```

### Sidebar Active State
```
bg-accent/10 border-l-[3px] border-accent text-accent icon-accent
```

### Sidebar Inactive
```
text-white/65 hover:text-white hover:bg-white/10
```

### Section Labels
```
text-[10px] uppercase tracking-widest text-white/40 font-medium px-4 py-2
```

---

## ALL SCREENS — REFERENCE CODES

### Auth
| Code | Route | Screen |
|---|---|---|
| A00 | `/login` | Admin Login |

### Overview
| Code | Route | Screen |
|---|---|---|
| A01 | `/dashboard` | Dashboard |
| A02 | `/analytics` | Revenue Analytics |

### Orders
| Code | Route | Screen |
|---|---|---|
| A03 | `/orders` | All Orders |
| A04 | `/orders/[id]` | Order Detail |
| A05 | `/delivery` | Delivery Tracking |
| A06 | `/returns` | Returns & Refunds |

### Catalogue
| Code | Route | Screen |
|---|---|---|
| A07 | `/products` | Products Management |
| A08 | `/products/[id]` | Add / Edit Product |
| A09 | `/categories` | Categories |
| A10 | `/inventory` | Inventory |

### Customers
| Code | Route | Screen |
|---|---|---|
| A11 | `/customers` | Customer List |
| A12 | `/reviews` | Feedback & Reviews |
| A13 | `/inbox` | Inbox & Queries |

### Finance
| Code | Route | Screen |
|---|---|---|
| A14 | `/payments` | Payments & Transactions |
| A15 | `/cod` | COD Management |

### Marketing
| Code | Route | Screen |
|---|---|---|
| A16 | `/coupons` | Coupons |
| A17 | `/notifications` | Push Notifications |
| A18 | `/banners` | Banners & Offers |

### Settings
| Code | Route | Screen |
|---|---|---|
| A19 | `/zones` | Delivery Zones |
| A20 | `/settings` | Store Settings |
| A21 | `/admin-users` | Admin Users |

### Modals (in respective pages)
| Code | Modal | Used In |
|---|---|---|
| M01 | Add/Edit Category | `/categories` |
| M02 | Update Order Status | `/orders/[id]` |
| M03 | Create Coupon | `/coupons` |
| M04 | Confirm Delete | All delete actions |

---

## FOLDER STRUCTURE

```
huseni_hub_admin/
├── CLAUDE.md                          ← This file
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
│
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx               ← A00
│   ├── (admin)/
│   │   ├── layout.tsx                 ← Sidebar + TopBar wrapper
│   │   ├── dashboard/page.tsx         ← A01
│   │   ├── analytics/page.tsx         ← A02
│   │   ├── orders/
│   │   │   ├── page.tsx               ← A03
│   │   │   └── [id]/page.tsx          ← A04
│   │   ├── delivery/page.tsx          ← A05
│   │   ├── returns/page.tsx           ← A06
│   │   ├── products/
│   │   │   ├── page.tsx               ← A07
│   │   │   └── [id]/page.tsx          ← A08
│   │   ├── categories/page.tsx        ← A09
│   │   ├── inventory/page.tsx         ← A10
│   │   ├── customers/page.tsx         ← A11
│   │   ├── reviews/page.tsx           ← A12
│   │   ├── inbox/page.tsx             ← A13
│   │   ├── payments/page.tsx          ← A14
│   │   ├── cod/page.tsx               ← A15
│   │   ├── coupons/page.tsx           ← A16
│   │   ├── notifications/page.tsx     ← A17
│   │   ├── banners/page.tsx           ← A18
│   │   ├── zones/page.tsx             ← A19
│   │   ├── settings/page.tsx          ← A20
│   │   └── admin-users/page.tsx       ← A21
│   ├── globals.css
│   └── layout.tsx                     ← Root layout, Poppins font
│
├── components/
│   ├── layout/
│   │   ├── sidebar.tsx                ← Full sidebar (client component)
│   │   ├── sidebar-nav-item.tsx       ← Single nav item with active state
│   │   ├── top-bar.tsx                ← Page title + search + bell + avatar
│   │   └── admin-layout.tsx           ← Composes sidebar + topbar + content
│   │
│   ├── shared/
│   │   ├── status-chip.tsx            ← Order status coloured chip
│   │   ├── kpi-card.tsx               ← Dashboard stat card
│   │   ├── data-table.tsx             ← TanStack Table v8 wrapper
│   │   ├── page-header.tsx            ← Page title + subtitle + action button
│   │   ├── search-input.tsx           ← Reusable search bar
│   │   ├── badge.tsx                  ← Notification/count badge
│   │   ├── empty-state.tsx            ← Empty table/list state
│   │   ├── confirm-delete-modal.tsx   ← M04 — type-to-confirm delete
│   │   ├── modal-wrapper.tsx          ← Base modal (portal, backdrop, animation)
│   │   └── section-header.tsx        ← Section title with optional action
│   │
│   ├── charts/
│   │   ├── revenue-line-chart.tsx     ← Recharts dual-line chart
│   │   ├── category-donut-chart.tsx   ← Recharts PieChart with innerRadius
│   │   ├── revenue-bar-chart.tsx      ← Horizontal bar chart
│   │   └── payment-stacked-chart.tsx  ← Stacked bar (prepaid vs COD)
│   │
│   └── features/                      ← Screen-specific components
│       ├── orders/
│       │   ├── order-row.tsx
│       │   ├── order-filters.tsx
│       │   ├── order-status-modal.tsx ← M02
│       │   └── order-timeline.tsx
│       ├── products/
│       │   ├── product-row.tsx
│       │   ├── image-uploader.tsx
│       │   └── variant-editor.tsx
│       ├── categories/
│       │   └── category-modal.tsx     ← M01
│       ├── coupons/
│       │   ├── coupon-card.tsx
│       │   └── coupon-modal.tsx       ← M03
│       ├── notifications/
│       │   └── notification-preview.tsx
│       └── inbox/
│           └── conversation-panel.tsx
│
├── lib/
│   ├── mock/                          ← ALL STATIC DATA LIVES HERE
│   │   ├── orders.ts
│   │   ├── products.ts
│   │   ├── customers.ts
│   │   ├── categories.ts
│   │   ├── coupons.ts
│   │   ├── notifications.ts
│   │   ├── reviews.ts
│   │   ├── payments.ts
│   │   ├── dashboard-stats.ts
│   │   └── analytics-data.ts
│   │
│   ├── types/
│   │   ├── order.ts
│   │   ├── product.ts
│   │   ├── customer.ts
│   │   ├── coupon.ts
│   │   ├── notification.ts
│   │   └── common.ts
│   │
│   └── utils/
│       ├── currency.ts                ← formatINR(amount: number): string
│       ├── date.ts                    ← formatDate(date: Date): string → "17 May 2026"
│       └── cn.ts                     ← clsx + tailwind-merge helper
│
└── public/
    └── logo.svg                       ← Huseni Hub gold H logo
```

---

## MOCK DATA SPECS

All mock data must use realistic Indian stationery store data:

**Customer Names:** Salim Husain, Priya Shah, Rajan Patel, Zainab Merchant, Amit Solanki, Fatema Khatri, Nirav Desai, Muskan Joshi

**Cities:** Godhra, Halol, Lunawada, Vadodara, Anand, Ahmedabad, Kalol

**Products:**
- Classmate Spiral Notebook A5 — ₹85 / MRP ₹120
- Reynolds 045 Carbure Pen Pack of 10 — ₹140 / MRP ₹200
- JK Copier A4 Paper 500 Sheets — ₹299 / MRP ₹350
- Apsara Platinum Pencil Box of 10 — ₹45 / MRP ₹60
- Camel Student Watercolour 12 Shades — ₹149 / MRP ₹180
- Navneet Youva Register A4 — ₹75 / MRP ₹95
- Faber-Castell Colour Pencils 24 — ₹320 / MRP ₹450

**Order IDs:** HH-XXXXXX format (e.g. HH-028491)
**AWB Numbers:** SR + 10 digits (e.g. SR8290183928)
**Razorpay IDs:** pay_XXXXXXXXXX format

---

## CHART SPECS (Recharts)

### Revenue Line Chart
- Gold line (#E8A020) + gold area fill (rgba 10% opacity) = current period
- Navy dashed line (#1C2951) = previous period
- Grid: horizontal dashed lines, color #E8E9ED
- Tooltip: white card with Poppins SemiBold value
- Period toggle: 7D / 30D / 90D

### Donut Chart (Orders by Category)
- 8 segments, gold-to-navy family palette
- Centre: total count SemiBold 24px
- Legend: colour dot + name + % + ₹ amount

### Horizontal Bar Chart
- Gradient fill: #E8A020 → #C47E10
- Category labels left-aligned 13px Regular
- Value labels right of bar, 13px SemiBold

### Stacked Bar (Prepaid vs COD)
- Navy = prepaid, Gold = COD
- Monthly x-axis, ₹ y-axis

---

## PACKAGE LIST (install these — no more, no less)

```json
{
  "dependencies": {
    "next": "^15.x",
    "react": "^19.x",
    "react-dom": "^19.x",
    "typescript": "^5.x",
    "tailwindcss": "^3.x",
    "@tailwindcss/typography": "^0.5.x",
    "clsx": "^2.x",
    "tailwind-merge": "^2.x",
    "lucide-react": "^0.x",
    "recharts": "^2.x",
    "@tanstack/react-table": "^8.x",
    "react-hook-form": "^7.x",
    "zod": "^3.x",
    "@hookform/resolvers": "^3.x",
    "react-hot-toast": "^2.x",
    "@radix-ui/react-dialog": "^1.x",
    "@radix-ui/react-dropdown-menu": "^2.x",
    "@radix-ui/react-tabs": "^1.x",
    "@radix-ui/react-select": "^2.x",
    "@radix-ui/react-switch": "^1.x",
    "@radix-ui/react-tooltip": "^1.x",
    "@radix-ui/react-popover": "^1.x"
  }
}
```

**Do NOT install:** axios, moment, lodash, jQuery, Bootstrap, MUI, Ant Design, Chakra UI.
**shadcn/ui** — use Radix primitives directly (listed above). Do not run `shadcn init` CLI.

---

## CODING STANDARDS

1. Every page file is a Server Component unless it needs `useState`/`useEffect`
2. Client components are in `components/` — mark with `"use client"` at top
3. All TanStack tables use the `<DataTable>` shared wrapper — never raw HTML `<table>`
4. All forms use `react-hook-form` + `zod` schema — no uncontrolled forms
5. Loading states: use `loading.tsx` in App Router for page-level skeletons
6. Error states: use `error.tsx` in App Router for page-level errors
7. Every modal is built on `<ModalWrapper>` which uses `@radix-ui/react-dialog`
8. `formatINR(85)` → `"₹85"`, `formatINR(100000)` → `"₹1,00,000"`
9. `formatDate(new Date())` → `"21 May 2026"`
10. `cn()` utility (clsx + tailwind-merge) for all conditional class merging

---

## WHAT NOT TO BUILD (in this phase)

- No real Firebase connection
- No real Razorpay dashboard links
- No image upload to Firebase Storage (use placeholder URLs)
- No real push notification sending
- No Shiprocket API calls
- No authentication middleware (mock logged-in as Murtuza / Super Admin)
- No email sending

Everything is static mock data that LOOKS real and matches the Claude Design prototype exactly.

---

*CLAUDE.md v1.0 — Huseni Hub Admin Panel*
*Last updated: May 2026*
*Do not modify this file during development sessions.*
