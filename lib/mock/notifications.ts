import { PushNotification } from "@/lib/types/notification";

export const mockNotifications: PushNotification[] = [
  { id: "N001", title: "Back to School Sale — 30% OFF!", body: "Shop now on Classmate, Navneet, and more. Limited time offer!", deepLink: "/coupons", target: "all", targetLabel: "All Users (1,284)", sentAt: "2026-05-17T09:00:00", deliveredCount: 1198, openCount: 275, totalRecipients: 1284 },
  { id: "N002", title: "Your order is out for delivery!", body: "HH-028490 will be delivered today between 10 AM - 2 PM.", deepLink: "/orders/HH-028490", target: "single", targetLabel: "Priya Shah", sentAt: "2026-05-21T09:15:00", deliveredCount: 1, openCount: 1, totalRecipients: 1 },
  { id: "N003", title: "Flash Sale: Reynolds Pens 30% OFF", body: "Stock running low! Grab your favourite pens before they run out.", deepLink: "/products/P002", target: "all", targetLabel: "All Users (1,284)", sentAt: "2026-05-15T11:00:00", deliveredCount: 1201, openCount: 312, totalRecipients: 1284 },
  { id: "N004", title: "New Arrival: Kokuyo Campus Notebooks", body: "Premium Japanese quality notebooks now available. Shop now!", deepLink: "/products/P015", target: "all", targetLabel: "All Users (1,284)", sentAt: "2026-05-16T10:00:00", deliveredCount: 1189, openCount: 198, totalRecipients: 1284 },
  { id: "N005", title: "We miss you! Come back for 10% OFF", body: "Use code WELCOME10 on your next order. Valid for 48 hours.", deepLink: "/coupons", target: "inactive", targetLabel: "Inactive 7+ Days (342)", sentAt: "2026-05-14T14:00:00", deliveredCount: 318, openCount: 89, totalRecipients: 342 },
  { id: "N006", title: "Godhra customers: Free delivery today!", body: "Order anything in Godhra city and get free delivery. Today only!", deepLink: "/", target: "city", targetLabel: "Godhra City", sentAt: "2026-05-13T08:00:00", deliveredCount: 287, openCount: 124, totalRecipients: 298 },
];

export const bannerMockData = [
  { id: "B001", title: "Back to School Sale", imageUrl: "/banners/back2school.jpg", position: "Home Hero", startDate: "2026-05-15", endDate: "2026-05-31", active: true },
  { id: "B002", title: "JK Paper Bulk Offer", imageUrl: "/banners/jkpaper.jpg", position: "Category", startDate: "2026-05-10", endDate: "2026-05-25", active: true },
  { id: "B003", title: "Art & Craft Festival", imageUrl: "/banners/artcraft.jpg", position: "Offers", startDate: "2026-05-20", endDate: "2026-06-05", active: true },
  { id: "B004", title: "Summer Stationery Pack", imageUrl: "/banners/summer.jpg", position: "Home Hero", startDate: "2026-06-01", endDate: "2026-06-30", active: false },
];
