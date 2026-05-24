export const dashboardStats = {
  todayOrders: 34,
  todayRevenue: 8240,
  pendingDeliveries: 7,
  lowStockAlerts: 3,
  trends: {
    orders: "+12% vs yesterday",
    revenue: "+₹1,200 vs yesterday",
    deliveries: "Needs attention",
    stock: "View products →",
  },
};

export const recentOrders = [
  { id: "HH-028491", customer: "Salim Husain", items: 3, amount: 330, method: "UPI", status: "Delivered" as const },
  { id: "HH-028490", customer: "Priya Shah", items: 1, amount: 85, method: "COD", status: "Out for Delivery" as const },
  { id: "HH-028489", customer: "Rajan Patel", items: 5, amount: 1373, method: "Card", status: "Packed" as const },
  { id: "HH-028488", customer: "Zainab Merchant", items: 2, amount: 298, method: "UPI", status: "Dispatched" as const },
  { id: "HH-028487", customer: "Amit Solanki", items: 5, amount: 440, method: "COD", status: "Confirmed" as const },
  { id: "HH-028486", customer: "Fatema Khatri", items: 2, amount: 469, method: "UPI", status: "Placed" as const },
  { id: "HH-028485", customer: "Nirav Desai", items: 5, amount: 1495, method: "Card", status: "Delivered" as const },
  { id: "HH-028484", customer: "Muskan Joshi", items: 3, amount: 175, method: "COD", status: "Cancelled" as const },
];

export const topProducts = [
  { rank: 1, name: "Classmate Spiral Notebook A5", unitsSold: 184, revenue: 15640 },
  { rank: 2, name: "JK Copier A4 Paper 500 Sheets", unitsSold: 97, revenue: 29003 },
  { rank: 3, name: "Reynolds 045 Carbure Pen Pack", unitsSold: 143, revenue: 20020 },
  { rank: 4, name: "Faber-Castell Colour Pencils 24", unitsSold: 62, revenue: 19840 },
  { rank: 5, name: "Camel Student Watercolour 12", unitsSold: 89, revenue: 13261 },
  { rank: 6, name: "Navneet Youva Register A4", unitsSold: 76, revenue: 5700 },
];

export const revenueChartData = {
  "7D": [
    { date: "15 May", revenue: 6820 },
    { date: "16 May", revenue: 7450 },
    { date: "17 May", revenue: 6200 },
    { date: "18 May", revenue: 8900 },
    { date: "19 May", revenue: 7340 },
    { date: "20 May", revenue: 7040 },
    { date: "21 May", revenue: 8240 },
  ],
  "30D": Array.from({ length: 30 }, (_, i) => ({
    date: `${i + 1} May`,
    revenue: Math.floor(5000 + Math.random() * 5000),
    prevRevenue: Math.floor(4000 + Math.random() * 4500),
  })),
  "90D": Array.from({ length: 12 }, (_, i) => {
    const weeks = ["W1 Feb", "W2 Feb", "W3 Feb", "W4 Feb", "W1 Mar", "W2 Mar", "W3 Mar", "W4 Mar", "W1 Apr", "W2 Apr", "W1 May", "W2 May"];
    return { date: weeks[i], revenue: Math.floor(40000 + Math.random() * 30000) };
  }),
};

export const categoryOrderData = [
  { name: "School Stationery", value: 142, revenue: 45820, color: "#E8A020" },
  { name: "Paper Products", value: 68, revenue: 29003, color: "#1C2951" },
  { name: "Art & Craft", value: 52, revenue: 18420, color: "#C47E10" },
  { name: "Office Supplies", value: 39, revenue: 12680, color: "#2D4070" },
  { name: "Books & Diaries", value: 21, revenue: 8940, color: "#EBF0FF" },
  { name: "Gift & Packaging", value: 14, revenue: 5620, color: "#FFF3D6" },
  { name: "Computer Access.", value: 8, revenue: 3840, color: "#4F5369" },
  { name: "Bulk/Wholesale", value: 4, revenue: 1475, color: "#9298A8" },
];
