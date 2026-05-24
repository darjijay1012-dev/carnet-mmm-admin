export type ConversationStatus = "Open" | "Resolved" | "Bulk Inquiry";

export interface Message {
  id: string;
  from: "customer" | "admin";
  text: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  customer: string;
  customerPhone: string;
  avatarInitials: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  status: ConversationStatus;
  messages: Message[];
}

export const mockConversations: Conversation[] = [
  {
    id: "INB001", customer: "Priya Shah", customerPhone: "+91 97654 32109", avatarInitials: "PS",
    lastMessage: "When will my order arrive?", lastTime: "10 min", unreadCount: 2, status: "Open",
    messages: [
      { id: "M001", from: "customer", text: "Hi, I placed an order (HH-028490) yesterday. When will it arrive?", timestamp: "Today, 10:02 AM" },
      { id: "M002", from: "admin", text: "Hello Priya! Your order is out for delivery today. Expected by 2 PM.", timestamp: "Today, 10:15 AM" },
      { id: "M003", from: "customer", text: "When will my order arrive?", timestamp: "Today, 10:45 AM" },
    ],
  },
  {
    id: "INB002", customer: "Rajan Patel", customerPhone: "+91 96543 21098", avatarInitials: "RP",
    lastMessage: "I need 200 notebooks for school.", lastTime: "1 hr", unreadCount: 0, status: "Bulk Inquiry",
    messages: [
      { id: "M004", from: "customer", text: "Hello, I'm looking for bulk notebooks for our school. Around 200 Classmate A5 notebooks. What is the bulk rate?", timestamp: "Today, 09:30 AM" },
      { id: "M005", from: "admin", text: "Hello Rajan ji! For 200+ units of Classmate A5, we offer ₹70 per notebook (vs ₹85 MRP). That's 17% off. Shall I create a custom order?", timestamp: "Today, 09:45 AM" },
      { id: "M006", from: "customer", text: "Yes please. I need 200 notebooks for school.", timestamp: "Today, 09:52 AM" },
    ],
  },
  {
    id: "INB003", customer: "Muskan Joshi", customerPhone: "+91 91098 76543", avatarInitials: "MJ",
    lastMessage: "Thank you for the quick resolution!", lastTime: "2 hr", unreadCount: 0, status: "Resolved",
    messages: [
      { id: "M007", from: "customer", text: "My order was cancelled but I haven't received a refund yet.", timestamp: "Today, 08:00 AM" },
      { id: "M008", from: "admin", text: "Hi Muskan, sorry for the inconvenience. The refund will be processed within 5-7 business days.", timestamp: "Today, 08:30 AM" },
      { id: "M009", from: "customer", text: "Thank you for the quick resolution!", timestamp: "Today, 08:35 AM" },
    ],
  },
  {
    id: "INB004", customer: "Fatema Khatri", customerPhone: "+91 93210 98765", avatarInitials: "FK",
    lastMessage: "Do you have watercolour refills?", lastTime: "3 hr", unreadCount: 1, status: "Open",
    messages: [
      { id: "M010", from: "customer", text: "Do you have watercolour refills for Camel sets?", timestamp: "Today, 07:30 AM" },
    ],
  },
  {
    id: "INB005", customer: "Amit Solanki", customerPhone: "+91 94321 09876", avatarInitials: "AS",
    lastMessage: "I want to place a standing order monthly.", lastTime: "Yesterday", unreadCount: 0, status: "Bulk Inquiry",
    messages: [
      { id: "M011", from: "customer", text: "I run a stationery shop in Godhra. I want to place a standing order monthly for JK Paper and Reynolds pens.", timestamp: "Yesterday, 4:00 PM" },
      { id: "M012", from: "admin", text: "Hello Amit ji! We can definitely set up a monthly recurring order. Let me share our wholesale catalog.", timestamp: "Yesterday, 4:30 PM" },
      { id: "M013", from: "customer", text: "I want to place a standing order monthly.", timestamp: "Yesterday, 5:00 PM" },
    ],
  },
];
