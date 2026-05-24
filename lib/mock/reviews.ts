export type ReviewStatus = "Pending" | "Approved" | "Rejected" | "Flagged";

export interface Review {
  id: string;
  productName: string;
  productImage: string;
  customerName: string;
  verifiedPurchase: boolean;
  rating: number;
  comment: string;
  date: string;
  status: ReviewStatus;
  orderId: string;
}

export const mockReviews: Review[] = [
  { id: "R001", productName: "Classmate Spiral Notebook A5", productImage: "/images/notebook.jpg", customerName: "Salim Husain", verifiedPurchase: true, rating: 5, comment: "Excellent quality notebook! The paper is smooth and ink doesn't bleed through. Perfect for my kids.", date: "2026-05-18", status: "Approved", orderId: "HH-028491" },
  { id: "R002", productName: "Reynolds 045 Carbure Pen Pack of 10", productImage: "/images/pen.jpg", customerName: "Priya Shah", verifiedPurchase: true, rating: 4, comment: "Good value for money. Smooth writing. One pen had a defect but rest were fine.", date: "2026-05-17", status: "Approved", orderId: "HH-028458" },
  { id: "R003", productName: "JK Copier A4 Paper 500 Sheets", productImage: "/images/paper.jpg", customerName: "Rajan Patel", verifiedPurchase: true, rating: 5, comment: "Superb paper quality. No jamming in printer. Will definitely reorder.", date: "2026-05-16", status: "Approved", orderId: "HH-028420" },
  { id: "R004", productName: "Camel Student Watercolour 12 Shades", productImage: "/images/watercolor.jpg", customerName: "Fatema Khatri", verifiedPurchase: true, rating: 3, comment: "Colors are vibrant but the brush that came with it broke after 2 uses. Disappointed.", date: "2026-05-19", status: "Pending", orderId: "HH-028465" },
  { id: "R005", productName: "Faber-Castell Colour Pencils 24", productImage: "/images/colorpencil.jpg", customerName: "Muskan Joshi", verifiedPurchase: true, rating: 5, comment: "Best colour pencils I've used! The colours are rich and the pencils are sturdy.", date: "2026-05-20", status: "Approved", orderId: "HH-028470" },
  { id: "R006", productName: "Apsara Platinum Pencil Box of 10", productImage: "/images/pencil.jpg", customerName: "Nirav Desai", verifiedPurchase: false, rating: 1, comment: "Total waste of money. All pencils broke on first use. Very poor quality.", date: "2026-05-15", status: "Flagged", orderId: "HH-028401" },
  { id: "R007", productName: "Navneet Youva Register A4", productImage: "/images/register.jpg", customerName: "Amit Solanki", verifiedPurchase: true, rating: 4, comment: "Nice hard cover and good paper quality. Lines are perfectly straight.", date: "2026-05-14", status: "Approved", orderId: "HH-028380" },
  { id: "R008", productName: "Classmate Spiral Notebook A5", productImage: "/images/notebook.jpg", customerName: "Zainab Merchant", verifiedPurchase: true, rating: 4, comment: "Good quality, sturdy spiral. Pages are a bit yellowish but okay for school use.", date: "2026-05-12", status: "Approved", orderId: "HH-028350" },
  { id: "R009", productName: "Reynolds 045 Carbure Pen Pack of 10", productImage: "/images/pen.jpg", customerName: "Karim Shaikh", verifiedPurchase: true, rating: 5, comment: "These pens last really long. Been using them for years. Best everyday pen.", date: "2026-05-11", status: "Approved", orderId: "HH-028330" },
  { id: "R010", productName: "JK Copier A4 Paper 500 Sheets", productImage: "/images/paper.jpg", customerName: "Hina Pathan", verifiedPurchase: true, rating: 2, comment: "Paper quality was poor this time. Got wet edges and some pages were stuck together.", date: "2026-05-20", status: "Pending", orderId: "HH-028421" },
  { id: "R011", productName: "Faber-Castell Colour Pencils 24", productImage: "/images/colorpencil.jpg", customerName: "Bhavesh Trivedi", verifiedPurchase: true, rating: 5, comment: "Amazing quality. My daughter loves these. The colours are exactly as shown.", date: "2026-05-18", status: "Approved", orderId: "HH-028455" },
  { id: "R012", productName: "Camel Student Watercolour 12 Shades", productImage: "/images/watercolor.jpg", customerName: "Deepa Verma", verifiedPurchase: true, rating: 3, comment: "Average quality. Expected more for this price. Only 8 out of 12 colours are usable.", date: "2026-05-21", status: "Pending", orderId: "HH-028486" },
];
