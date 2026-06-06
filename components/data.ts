import type { Customer, Concern, FeedbackEntry } from "@/components/types";
import type { MarketingChannelConfig, CustomerGroup, Promotion } from "@/components/types";
import type { StorePromotion } from "@/components/types";
import type { PromotionType } from "@/components/promotions/types";

export const AVATAR_STYLES = [
  { bg: "#E1F5EE", color: "#085041" },
  { bg: "#EEEDFE", color: "#3C3489" },
  { bg: "#FAECE7", color: "#712B13" },
  { bg: "#E6F1FB", color: "#0C447C" },
  { bg: "#FBEAF0", color: "#72243E" },
];

export interface PromotionTypeConfig {
  label: string;
  icon:  string;
  color: string;
}

export const PROMOTION_TYPE_CONFIG: Record<PromotionType, PromotionTypeConfig> = {
  Discount:        { label: "Discount",       icon: "ti-percentage",    color: "#3B82F6" },
  Voucher:         { label: "Voucher Code",   icon: "ti-ticket",        color: "#8B5CF6" },
  FreeShipping:    { label: "Free Shipping",  icon: "ti-truck",         color: "#10B981" },
  BuyOneGetOne:    { label: "Buy One Get One",icon: "ti-shopping-cart", color: "#F59E0B" },
  Cashback:        { label: "Cashback",       icon: "ti-cash-banknote", color: "#EF4444" },
};

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 1,
    firstname: "Maria",
    lastname:  "Santos",
    initials:  "MS",
    email:     "maria.santos@email.com",
    phone:     "+63 917 123 4567",
    type:      "vip",
    status:    "active",
    location:  "Makati City",
    created:   "Jan 16, 2022",
    avatarIndex: 0,
    orders: [
      { id: "#ORD-4821", product: "Ube Halaya Classic (Large Jars x5)",  date: "Apr 28, 2026", amount: "₱2,500",  status: "delivered" },
      { id: "#ORD-4190", product: "Ube Halaya with Cheese (Tub)",        date: "Feb 12, 2026", amount: "₱850",    status: "delivered" },
      { id: "#ORD-3870", product: "Ube Halaya Special Gift Pack",        date: "Nov 4, 2025",  amount: "₱1,200",  status: "refunded"  },
    ],
    interactions: [
      { type: "Complaint", title: "Billing Discrepancy Report",      date: "May 2, 2026",  sentAt: "2026-05-02T08:30:00Z", channel: "email",  text: "Reported billing discrepancy in March delivery invoice." },
      { type: "Inquiry",   title: "Catering Package Upgrade Inquiry", date: "Apr 15, 2026", sentAt: "2026-04-15T10:00:00Z", channel: "in-app", text: "Asked about upgrading to the Fiesta Catering Package."  },
      { type: "Request",   title: "Custom Label Request",             date: "Mar 3, 2026",  sentAt: "2026-03-03T14:20:00Z", channel: "email",  text: "Requested custom label print for a birthday event order." },
    ],
    feedback: [
      { stars: 5, text: "The Classic Ube Halaya saved us countless hours of prep for our family reunion.", date: "Mar 2026" },
      { stars: 4, text: "The cheese topping works well, though shipping updates could be clearer.",        date: "Feb 2026" },
    ],
    concerns: [
      {
        id: "c1", customerId: 1, customerName: "Maria Santos",
        type: "Complaint", subject: "Invoice not received",
        detail: "I have not received my receipt/invoice for the April event. Please resend.",
        status: "pending", date: "May 6, 2026",
      },
    ],
    totalSpend: "₱4,550", totalOrders: 3, openTickets: 1,
  },
  {
    id: 2,
    firstname: "Ramon",
    lastname:  "dela Cruz",
    initials:  "RC",
    email:     "ramon.dc@bizmail.ph",
    phone:     "+63 918 987 6543",
    type:      "active",
    status:    "active",
    location:  "Quezon City",
    created:   "Jun 10, 2023",
    avatarIndex: 1,
    orders: [
      { id: "#ORD-4755", product: "Ube Halaya Leche Flan Mashup", date: "Apr 10, 2026", amount: "₱1,800", status: "processing" },
      { id: "#ORD-4300", product: "Express Courier Delivery",     date: "Dec 20, 2025", amount: "₱300",   status: "delivered"  },
    ],
    interactions: [
      { type: "Request",   title: "Add Jars to Active Order",        date: "Apr 18, 2026", sentAt: "2026-04-18T09:00:00Z", channel: "in-app", text: "Requested additional jars added to the active processing order." },
      { type: "Complaint", title: "Late Holiday Dispatch Complaint",  date: "Jan 7, 2026",  sentAt: "2026-01-07T11:30:00Z", channel: "email",  text: "Reported late dispatch during peak holiday delivery hours." },
    ],
    feedback: [
      { stars: 3, text: "Decent flavor but delivery can lag during busy holiday rush hours.", date: "Jan 2026" },
    ],
    concerns: [
      {
        id: "c2", customerId: 2, customerName: "Ramon dela Cruz",
        type: "Request", subject: "Enable SMS notifications",
        detail: "I would like to receive SMS alerts for order dispatch and rider delivery status updates.",
        status: "resolved", date: "Apr 30, 2026",
      },
    ],
    totalSpend: "₱2,100", totalOrders: 2, openTickets: 1,
  },
  {
    id: 3,
    firstname: "Jenny",
    lastname:  "Reyes",
    initials:  "JR",
    email:     "j.reyes@techstart.ph",
    phone:     "+63 920 456 7890",
    type:      "institutional",
    status:    "active",
    location:  "Cebu City",
    created:   "Sep 14, 2024",
    avatarIndex: 2,
    orders: [
      { id: "#ORD-4890", product: "Reseller Starter Bundle (20 Jars)", date: "May 1, 2026", amount: "₱6,500", status: "delivered" },
    ],
    interactions: [
      { type: "Inquiry", title: "Distributor Shipping & Shelf Life",  date: "Apr 28, 2026", sentAt: "2026-04-28T08:00:00Z", channel: "email", text: "Asked about regional distributor shipping protocols and shelf-life extension." },
    ],
    feedback: [
      { stars: 5, text: "Outstanding partner onboarding experience! The customer service team was very helpful.", date: "May 2026" },
    ],
    concerns: [
      {
        id: "c4", customerId: 3, customerName: "Jenny Reyes",
        type: "Inquiry", subject: "Inter-island cold-chain shipping",
        detail: "We are based in Cebu. Do you use cold-chain couriers or should we coordinate airport-to-airport cargo?",
        status: "resolved", date: "Apr 28, 2026",
      },
    ],
    totalSpend: "₱6,500", totalOrders: 1, openTickets: 0,
  },
  {
    id: 4,
    firstname: "Carlos",
    lastname:  "Mendoza",
    initials:  "CM",
    email:     "carlos.m@mfgcorp.ph",
    phone:     "+63 915 234 5678",
    type:      "active",
    status:    "active",
    location:  "Manila",
    created:   "Mar 20, 2021",
    avatarIndex: 3,
    orders: [
      { id: "#ORD-2900", product: "Ube Halaya Classic",              date: "Aug 14, 2024", amount: "₱450", status: "delivered" },
      { id: "#ORD-1850", product: "Food Safety Handling Guide (x5)", date: "Apr 2, 2023",  amount: "₱200", status: "delivered" },
    ],
    interactions: [
      { type: "Complaint", title: "Sweetness Inconsistency Report", date: "Sep 2, 2024", sentAt: "2024-09-02T11:00:00Z", channel: "email", text: "Reported batch consistency issue with sweetness level. Resolved with replacement." },
    ],
    feedback: [
      { stars: 4, text: "Flavor profile is robust. Initial order required feedback on sweetness but runs great now.", date: "Aug 2024" },
    ],
    concerns: [],
    totalSpend: "₱650", totalOrders: 2, openTickets: 0,
  },
  {
    id: 5,
    firstname: "Angela",
    lastname:  "Torres",
    initials:  "AT",
    email:     "angela.t@retail365.ph",
    phone:     "+63 916 789 0123",
    type:      "inactive",
    status:    "inactive",
    location:  "Davao City",
    created:   "Nov 5, 2020",
    avatarIndex: 4,
    orders: [
      { id: "#ORD-4900", product: "Hotel Corporate Contract (Monthly Supply)", date: "May 5, 2026",  amount: "₱45,000", status: "processing" },
      { id: "#ORD-4500", product: "Ube Halaya Wholesale — Assorted Tubs",      date: "Nov 1, 2025",  amount: "₱32,000", status: "delivered"  },
      { id: "#ORD-3200", product: "Priority Logistics Insurance (1yr)",        date: "May 15, 2024", amount: "₱5,000",  status: "delivered"  },
    ],
    interactions: [
      { type: "Request",   title: "B2B Account Manager Request",    date: "May 3, 2026",  sentAt: "2026-05-03T08:45:00Z", channel: "in-app", text: "Requested dedicated B2B account manager for upcoming wholesale contract renewal." },
      { type: "Inquiry",   title: "Multi-Branch Drop-Shipping",     date: "Mar 12, 2026", sentAt: "2026-03-12T10:00:00Z", channel: "email",  text: "Asked about multi-branch drop-shipping options for 3 retail locations."          },
      { type: "Complaint", title: "Billing Format Mismatch",        date: "Feb 1, 2026",  sentAt: "2026-02-01T09:15:00Z", channel: "email",  text: "Billing format did not match their corporate finance system."                    },
    ],
    feedback: [
      { stars: 5, text: "We rely on this brand across all our retail branches. Quality consistency has been fantastic.", date: "Jan 2026" },
      { stars: 5, text: "The wholesale tier gives us exactly the profit margins we need.",                               date: "Nov 2025" },
    ],
    concerns: [
      {
        id: "c5", customerId: 5, customerName: "Angela Torres",
        type: "Request", subject: "Dedicated account manager",
        detail: "Requesting a dedicated corporate sales representative for our upcoming annual contract renewal.",
        status: "pending", date: "May 3, 2026",
      },
    ],
    totalSpend: "₱82,000", totalOrders: 3, openTickets: 1,
  },
  {
    id: 8,
    firstname: "Patricia",
    lastname:  "Lim",
    initials:  "PL",
    email:     "patricia.lim@unigroup.ph",
    phone:     "+63 917 555 8822",
    type:      "vip",
    status:    "active",
    location:  "BGC, Taguig",
    created:   "Feb 3, 2021",
    avatarIndex: 1,
    orders: [
      { id: "#ORD-4910", product: "VIP Annual Subscription Box",    date: "May 10, 2026", amount: "₱12,000", status: "delivered"  },
      { id: "#ORD-4620", product: "Ube Halaya Deluxe Gift Set x10", date: "Dec 18, 2025", amount: "₱8,500",  status: "delivered"  },
      { id: "#ORD-4105", product: "Ube Halaya Classic (Large x8)",  date: "Sep 5, 2025",  amount: "₱4,000",  status: "delivered"  },
      { id: "#ORD-3700", product: "Seasonal Flavors Sampler Pack",  date: "May 3, 2025",  amount: "₱2,200",  status: "refunded"   },
    ],
    interactions: [
      { type: "Inquiry",   title: "Seasonal Flavors Pre-Order",      date: "May 8, 2026",  sentAt: "2026-05-08T10:00:00Z", channel: "in-app", text: "Asked about new seasonal flavors and pre-order availability." },
      { type: "Request",   title: "Corporate Branded Packaging",     date: "Feb 20, 2026", sentAt: "2026-02-20T14:00:00Z", channel: "email",  text: "Requested branded packaging for a corporate giveaway event." },
      { type: "Complaint", title: "Damaged Jar in Sampler Pack",     date: "Oct 5, 2025",  sentAt: "2025-10-05T09:00:00Z", channel: "email",  text: "Reported that sampler pack arrived with one damaged jar." },
    ],
    feedback: [
      { stars: 5, text: "The VIP subscription is absolutely worth it. New flavors every quarter!", date: "May 2026" },
      { stars: 5, text: "Premium packaging, premium taste. My go-to gift for clients.",            date: "Dec 2025" },
    ],
    concerns: [],
    totalSpend: "₱26,700", totalOrders: 4, openTickets: 0,
  },
  {
    id: 9,
    firstname: "Eduardo",
    lastname:  "Buenaventura",
    initials:  "EB",
    email:     "ed.bv@foodservice.ph",
    phone:     "+63 919 303 7766",
    type:      "institutional",
    status:    "active",
    location:  "Parañaque City",
    created:   "Aug 22, 2023",
    avatarIndex: 3,
    orders: [
      { id: "#ORD-4870", product: "Bulk Supply Contract — Hotels (Q2)", date: "Apr 15, 2026", amount: "₱55,000", status: "processing" },
      { id: "#ORD-4410", product: "Bulk Supply Contract — Hotels (Q1)", date: "Jan 10, 2026", amount: "₱55,000", status: "delivered"  },
      { id: "#ORD-3950", product: "Cold Storage Trial Delivery",        date: "Aug 5, 2025",  amount: "₱3,500",  status: "delivered"  },
    ],
    interactions: [
      { type: "Request", title: "Advance Invoice for Q3",         date: "Apr 12, 2026", sentAt: "2026-04-12T09:00:00Z", channel: "email",  text: "Requested advance invoice for Q3 procurement planning." },
      { type: "Inquiry", title: "Halal Certification Docs",       date: "Mar 1, 2026",  sentAt: "2026-03-01T09:00:00Z", channel: "in-app", text: "Asked about halal certification documentation for hotel partner." },
    ],
    feedback: [
      { stars: 5, text: "Reliable supply and consistent product quality. Our hotel guests love it.", date: "Feb 2026" },
    ],
    concerns: [
      {
        id: "c9", customerId: 9, customerName: "Eduardo Buenaventura",
        type: "Inquiry", subject: "Halal certification docs",
        detail: "We need official halal certification documents for our partner hotel's F&B compliance review.",
        status: "pending", date: "Mar 1, 2026",
      },
    ],
    totalSpend: "₱113,500", totalOrders: 3, openTickets: 1,
  },
  {
    id: 10,
    firstname: "Sophia",
    lastname:  "Guerrero",
    initials:  "SG",
    email:     "sophia.g@homemakers.ph",
    phone:     "+63 920 812 4455",
    type:      "active",
    status:    "active",
    location:  "Mandaluyong",
    created:   "Mar 11, 2025",
    avatarIndex: 4,
    orders: [
      { id: "#ORD-4800", product: "Ube Halaya Classic (Tub x2)", date: "Apr 30, 2026", amount: "₱900",  status: "delivered" },
      { id: "#ORD-4650", product: "Ube Macapuno Fusion Jar",     date: "Jan 22, 2026", amount: "₱550",  status: "delivered" },
    ],
    interactions: [
      { type: "Inquiry", title: "Sugar-Free Variants Inquiry",   date: "May 1, 2026",  sentAt: "2026-05-01T08:00:00Z", channel: "in-app", text: "Asked about sugar-free variants and shelf life after opening." },
      { type: "Request", title: "Recipe Card Bundle Request",    date: "Feb 10, 2026", sentAt: "2026-02-10T10:00:00Z", channel: "email",  text: "Requested recipe card bundle to be included with next order." },
    ],
    feedback: [
      { stars: 4, text: "Love the flavor variety! Hoping for a sugar-free version soon.", date: "Apr 2026" },
    ],
    concerns: [],
    totalSpend: "₱1,450", totalOrders: 2, openTickets: 0,
  },
  {
    id: 11,
    firstname: "Jerome",
    lastname:  "Castillo",
    initials:  "JC",
    email:     "jerome.c@cateringph.com",
    phone:     "+63 918 644 3312",
    type:      "active",
    status:    "active",
    location:  "Las Piñas City",
    created:   "Jul 7, 2023",
    avatarIndex: 2,
    orders: [
      { id: "#ORD-4780", product: "Catering Pack — Fiesta Bundle x3", date: "Apr 25, 2026", amount: "₱7,200", status: "delivered"  },
      { id: "#ORD-4560", product: "Catering Pack — Standard x2",      date: "Feb 5, 2026",  amount: "₱4,800", status: "delivered"  },
      { id: "#ORD-4220", product: "Ube Halaya Classic (Jar x10)",     date: "Oct 12, 2025", amount: "₱5,000", status: "cancelled"  },
    ],
    interactions: [
      { type: "Request",   title: "Rush Delivery for Fiesta Event",  date: "Apr 22, 2026", sentAt: "2026-04-22T07:30:00Z", channel: "in-app", text: "Requested rush delivery for upcoming fiesta event booking." },
      { type: "Complaint", title: "Order Cancelled Without Notice",   date: "Oct 15, 2025", sentAt: "2025-10-15T10:00:00Z", channel: "email",  text: "Order cancelled due to late confirmation from supplier end." },
    ],
    feedback: [
      { stars: 4, text: "Great for catering events. The bulk fiesta packs are a massive hit with guests.", date: "Apr 2026" },
      { stars: 2, text: "October order was cancelled last-minute without adequate notice.",                date: "Oct 2025" },
    ],
    concerns: [
      {
        id: "c11", customerId: 11, customerName: "Jerome Castillo",
        type: "Complaint", subject: "Cancelled order with no notice",
        detail: "Order #ORD-4220 was cancelled without prior notification. We had already promised the items for our event.",
        status: "resolved", date: "Oct 15, 2025",
      },
    ],
    totalSpend: "₱17,000", totalOrders: 3, openTickets: 0,
  },
  {
    id: 12,
    firstname: "Kristine",
    lastname:  "Villafuerte",
    initials:  "KV",
    email:     "kris.vf@pasteleria.ph",
    phone:     "+63 921 774 9900",
    type:      "vip",
    status:    "active",
    location:  "San Juan City",
    created:   "Apr 30, 2022",
    avatarIndex: 0,
    orders: [
      { id: "#ORD-4920", product: "Pastry Kitchen Supply — Ube Base x20", date: "May 12, 2026", amount: "₱18,000", status: "processing" },
      { id: "#ORD-4700", product: "Ube Halaya Premium Large Tub x12",     date: "Mar 8, 2026",  amount: "₱14,400", status: "delivered"  },
      { id: "#ORD-4490", product: "Seasonal Holiday Bundle",              date: "Dec 10, 2025", amount: "₱9,600",  status: "delivered"  },
    ],
    interactions: [
      { type: "Inquiry", title: "Custom Flavoring Options",      date: "May 10, 2026", sentAt: "2026-05-10T11:00:00Z", channel: "email",  text: "Asked about custom flavoring options for pastry base production." },
      { type: "Request", title: "Monthly Standing Order Setup",  date: "Mar 5, 2026",  sentAt: "2026-03-05T09:00:00Z", channel: "in-app", text: "Requested monthly standing order setup for pastry kitchen supply." },
    ],
    feedback: [
      { stars: 5, text: "Our pastry kitchen runs on this. The ube base is consistently smooth and vibrant.", date: "Mar 2026" },
      { stars: 5, text: "Best ube product on the market for professional pastry use, hands down.",           date: "Dec 2025" },
    ],
    concerns: [],
    totalSpend: "₱42,000", totalOrders: 3, openTickets: 0,
  },
  {
    id: 13,
    firstname: "Danilo",
    lastname:  "Ramos",
    initials:  "DR",
    email:     "d.ramos@growers.ph",
    phone:     "+63 916 400 5511",
    type:      "inactive",
    status:    "inactive",
    location:  "Pampanga",
    created:   "Jun 18, 2020",
    avatarIndex: 1,
    orders: [
      { id: "#ORD-2100", product: "Ube Halaya Classic Jar x6", date: "Mar 22, 2023", amount: "₱2,700", status: "delivered" },
      { id: "#ORD-1500", product: "Ube Halaya Tasting Set",    date: "Jul 4, 2022",  amount: "₱750",   status: "delivered" },
    ],
    interactions: [
      { type: "Inquiry", title: "Farm Source & Private Label Inquiry", date: "Mar 20, 2023", sentAt: "2023-03-20T10:00:00Z", channel: "email", text: "Inquired about sourcing ube directly from the farm for private labeling." },
    ],
    feedback: [
      { stars: 3, text: "Good product but became too expensive after prices went up in 2023.", date: "Mar 2023" },
    ],
    concerns: [],
    totalSpend: "₱3,450", totalOrders: 2, openTickets: 0,
  },
  {
    id: 14,
    firstname: "Luisa",
    lastname:  "Fernandez",
    initials:  "LF",
    email:     "luisa.f@bakerystudio.ph",
    phone:     "+63 917 229 6637",
    type:      "active",
    status:    "active",
    location:  "Pasay City",
    created:   "Oct 19, 2024",
    avatarIndex: 3,
    orders: [
      { id: "#ORD-4760", product: "Ube Halaya Classic Tub x4",   date: "Apr 18, 2026", amount: "₱1,800", status: "delivered" },
      { id: "#ORD-4540", product: "Ube Halaya Cream Cheese Jar", date: "Jan 30, 2026", amount: "₱700",   status: "delivered" },
    ],
    interactions: [
      { type: "Inquiry", title: "Wholesale Pricing for Bakery", date: "Apr 16, 2026", sentAt: "2026-04-16T09:00:00Z", channel: "email", text: "Asked about wholesale pricing for monthly bakery orders above 20 jars." },
    ],
    feedback: [
      { stars: 5, text: "Perfect texture for cake filling. Customers always ask what the ube filling is!", date: "Apr 2026" },
    ],
    concerns: [],
    totalSpend: "₱2,500", totalOrders: 2, openTickets: 0,
  },
  {
    id: 15,
    firstname: "Armando",
    lastname:  "Ocampo",
    initials:  "AO",
    email:     "armando.o@logistics.ph",
    phone:     "+63 919 088 2244",
    type:      "inactive",
    status:    "suspended",
    location:  "Caloocan City",
    created:   "May 5, 2021",
    avatarIndex: 2,
    orders: [
      { id: "#ORD-1900", product: "Ube Halaya Sampler Set", date: "Aug 30, 2022", amount: "₱550", status: "delivered" },
    ],
    interactions: [],
    feedback: [
      { stars: 4, text: "Nice introductory set. Never got around to ordering more but would consider it.", date: "Sep 2022" },
    ],
    concerns: [],
    totalSpend: "₱550", totalOrders: 1, openTickets: 0,
  },
];

export const LEAD_CUSTOMERS: Customer[] = [
  {
    id: 6,
    firstname: "Bea",
    lastname:  "Navarro",
    initials:  "BN",
    email:     "bea.nav@startup.ph",
    phone:     "+63 921 111 2222",
    type:      "lead",
    status:    "active",
    location:  "Taguig City",
    created:   "May 12, 2026",
    avatarIndex: 0,
    orders: [], interactions: [], feedback: [], concerns: [],
    totalSpend: "₱0", totalOrders: 0, openTickets: 0,
  },
  {
    id: 7,
    firstname: "Marco",
    lastname:  "Villanueva",
    initials:  "MV",
    email:     "marco.v@bizdev.ph",
    phone:     "+63 922 333 4444",
    type:      "lead",
    status:    "active",
    location:  "Pasig City",
    created:   "May 10, 2026",
    avatarIndex: 1,
    orders: [],
    interactions: [
      { type: "Marketing", title: "Welcome Email Campaign", date: "May 10, 2026", sentAt: "2026-05-10T08:00:00Z", channel: "email", text: "Sent Welcome to CRMS email campaign." },
    ],
    feedback: [], concerns: [],
    totalSpend: "₱0", totalOrders: 0, openTickets: 0,
  },
  {
    id: 16,
    firstname: "Clarisse",
    lastname:  "Domingo",
    initials:  "CD",
    email:     "clarisse.d@bloom.ph",
    phone:     "+63 920 667 5533",
    type:      "lead",
    status:    "active",
    location:  "Antipolo City",
    created:   "May 20, 2026",
    avatarIndex: 4,
    orders: [],
    interactions: [
      { type: "Marketing", title: "Facebook Ad Click", date: "May 20, 2026", sentAt: "2026-05-20T13:00:00Z", channel: "facebook", text: "Clicked Facebook ad for Ube Halaya Classic promo." },
    ],
    feedback: [], concerns: [],
    totalSpend: "₱0", totalOrders: 0, openTickets: 0,
  },
  {
    id: 17,
    firstname: "Reginald",
    lastname:  "Santos",
    initials:  "RS",
    email:     "reg.s@freshmarket.ph",
    phone:     "+63 921 900 1122",
    type:      "lead",
    status:    "active",
    location:  "Marikina City",
    created:   "May 18, 2026",
    avatarIndex: 3,
    orders: [],
    interactions: [
      { type: "Marketing", title: "Landing Page Sign-Up", date: "May 18, 2026", sentAt: "2026-05-18T10:00:00Z", channel: "in-app",  text: "Signed up via website landing page — Summer Sale 2026." },
      { type: "Marketing", title: "Welcome Email Opened", date: "May 19, 2026", sentAt: "2026-05-19T09:30:00Z", channel: "email",   text: "Opened follow-up welcome email." },
    ],
    feedback: [], concerns: [],
    totalSpend: "₱0", totalOrders: 0, openTickets: 0,
  },
  {
    id: 18,
    firstname: "Nicole",
    lastname:  "Aguilar",
    initials:  "NA",
    email:     "nicole.a@organicph.com",
    phone:     "+63 917 451 8899",
    type:      "lead",
    status:    "active",
    location:  "Muntinlupa City",
    created:   "May 15, 2026",
    avatarIndex: 0,
    orders: [], interactions: [], feedback: [], concerns: [],
    totalSpend: "₱0", totalOrders: 0, openTickets: 0,
  },
];

export const ALL_CUSTOMERS: Customer[] = [...MOCK_CUSTOMERS, ...LEAD_CUSTOMERS];

export const INITIAL_CONCERNS: Concern[] = MOCK_CUSTOMERS.flatMap((c) => c.concerns ?? []);

export const CHANNELS: MarketingChannelConfig[] = [
  { id: "facebook",  label: "Facebook",  icon: "ti ti-brand-facebook",  color: "#1877F2", bgColor: "#EEF4FF" },
  { id: "tiktok",    label: "TikTok",    icon: "ti ti-brand-tiktok",    color: "#ff0050", bgColor: "#F5F5F5" },
  { id: "instagram", label: "Instagram", icon: "ti ti-brand-instagram", color: "#DD2A7B", bgColor: "#FFF0F5" },
  { id: "email",     label: "Email",     icon: "ti ti-mail",            color: "#08851b", bgColor: "#EFF9FF" },
];

export const CUSTOMER_GROUPS: CustomerGroup[] = [
  { id: "vip",       name: "VIP Customers",   count: 142 },
  { id: "new",       name: "New Customers",   count: 328 },
  { id: "inactive",  name: "Inactive (90d+)", count: 215 },
  { id: "wholesale", name: "Wholesale",       count: 67  },
  { id: "retail",    name: "Retail",          count: 894 },
];

export const ADMIN_FEEDBACK: FeedbackEntry[] = MOCK_CUSTOMERS.flatMap((c) =>
  c.feedback.map((f, i) => ({
    id:           `f-${c.id}-${i}`,
    customerId:   c.id,
    customerName: `${c.firstname} ${c.lastname}`,
    product:      c.orders[0]?.product ?? "General",
    rating:       f.stars as FeedbackEntry["rating"],
    comment:      f.text,
    date:         f.date,
    anonymous:    false,
  }))
);

export const SAMPLE_PROMOTIONS: Promotion[] = [
  {
    id: "promo-001",
    campaignId: "camp-2026-summer",
    title: "Summer Sale 2026 – Up to 50% Off!",
    message: "Beat the heat with our biggest summer sale yet! Shop now and enjoy up to 50% off on selected items.",
    channels: ["in-app", "email"],
    targetType: "all",
    status: "sent",
    sentAt: "2026-06-01T09:00:00Z",
    createdAt: "2026-05-28T10:00:00Z",
    createdBy: "Marketing Staff",
    recipientCount: 1646,
  },
  {
    id: "promo-002",
    campaignId: "camp-2026-summer",
    title: "Exclusive VIP Early Access",
    message: "You're one of our valued VIP customers! Enjoy early access to our new collection before anyone else. Use code VIP20.",
    channels: ["email"],
    targetType: "group",
    targetGroupIds: ["vip"],
    status: "sent",
    sentAt: "2026-05-15T08:00:00Z",
    createdAt: "2026-05-14T14:00:00Z",
    createdBy: "Marketing Staff",
    recipientCount: 142,
  },
];

import type { SupportTicket } from "./types";

export const MOCK_TICKETS: SupportTicket[] = [
  {
    id: "TKT-001", customerId: 1, customerName: "Maria Santos", initials: "MS", avatarIndex: 0,
    subject: "Invoice not received for April event", type: "concern", channel: "in-app",
    status: "unread", createdAt: "2026-05-06T09:14:00Z", updatedAt: "2026-05-06T09:14:00Z",
    messages: [{ id: "m1", sender: "customer", text: "Hi, I have not received my receipt/invoice for the April event. I ordered ₱2,500 worth of Ube Halaya Classic last April 28. Can you please resend it to my email?", timestamp: "2026-05-06T09:14:00Z", read: false }],
  },
  {
    id: "TKT-002", customerId: 2, customerName: "Ramon dela Cruz", initials: "RC", avatarIndex: 1,
    subject: "Enable SMS notifications for my orders", type: "request", channel: "email",
    status: "read", createdAt: "2026-04-30T14:22:00Z", updatedAt: "2026-04-30T15:10:00Z",
    messages: [
      { id: "m2", sender: "customer", text: "Good afternoon! I would like to receive SMS alerts for order dispatch and rider delivery status updates. Is this something you can enable on my account?", timestamp: "2026-04-30T14:22:00Z", read: true },
      { id: "m3", sender: "admin",    text: "Hi Ramon! Thanks for reaching out. We've noted your request and our tech team is working on SMS notification support. We'll update you as soon as it's available on your account.", timestamp: "2026-04-30T15:10:00Z", read: true },
    ],
  },
  {
    id: "TKT-003", customerId: 3, customerName: "Jenny Reyes", initials: "JR", avatarIndex: 2,
    subject: "Inter-island cold-chain shipping inquiry", type: "inquiry", channel: "in-app",
    status: "resolved", createdAt: "2026-04-28T10:05:00Z", updatedAt: "2026-04-28T16:30:00Z",
    messages: [
      { id: "m4", sender: "customer", text: "We are based in Cebu. Do you use cold-chain couriers for deliveries here, or should we coordinate airport-to-airport cargo for bulk orders?", timestamp: "2026-04-28T10:05:00Z", read: true },
      { id: "m5", sender: "admin",    text: "Hi Jenny! Great question. We currently partner with LBC and Grab Express for cold-chain deliveries to Cebu. For bulk orders over 20 jars, we recommend coordinating 2J's Cargo for airport-to-airport transport. Our team can arrange this for you directly.", timestamp: "2026-04-28T16:30:00Z", read: true },
    ],
  },
  {
    id: "TKT-004", customerId: 5, customerName: "Angela Torres", initials: "AT", avatarIndex: 4,
    subject: "Requesting dedicated account manager", type: "request", channel: "in-app",
    status: "open", createdAt: "2026-05-03T08:45:00Z", updatedAt: "2026-05-03T08:45:00Z",
    messages: [{ id: "m6", sender: "customer", text: "Hello! We are approaching our annual contract renewal and would like to request a dedicated corporate sales representative to handle our account. We have 3 branch locations and a monthly order volume of around ₱45,000.", timestamp: "2026-05-03T08:45:00Z", read: true }],
  },
  {
    id: "TKT-005", customerId: 4, customerName: "Carlos Mendoza", initials: "CM", avatarIndex: 3,
    subject: "Batch sweetness consistency issue", type: "concern", channel: "email",
    status: "resolved", createdAt: "2026-09-02T11:00:00Z", updatedAt: "2026-09-02T14:20:00Z",
    messages: [
      { id: "m7", sender: "customer", text: "I noticed that the last batch of Ube Halaya Classic had a noticeably different sweetness level compared to previous orders. The product tasted less sweet than usual. Is there a way to get a replacement?", timestamp: "2026-09-02T11:00:00Z", read: true },
      { id: "m8", sender: "admin",    text: "Hi Carlos! We sincerely apologize for the inconsistency. We've flagged this with our production team. A replacement batch will be dispatched to you within 2-3 business days at no charge. Thank you for letting us know!", timestamp: "2026-09-02T14:20:00Z", read: true },
    ],
  },
  {
    id: "TKT-006", customerId: 9, customerName: "Eduardo Buenaventura", initials: "EB", avatarIndex: 3,
    subject: "Halal certification docs", type: "inquiry", channel: "in-app",
    status: "open", createdAt: "2026-03-01T09:00:00Z", updatedAt: "2026-03-01T09:00:00Z",
    messages: [{ id: "m-eb-1", sender: "customer", text: "We need official halal certification documents for our partner hotel's F&B compliance review.", timestamp: "2026-03-01T09:00:00Z", read: true }],
  },
  {
    id: "TKT-007", customerId: 11, customerName: "Jerome Castillo", initials: "JC", avatarIndex: 2,
    subject: "Cancelled order with no notice", type: "concern", channel: "email",
    status: "resolved", createdAt: "2025-10-15T10:00:00Z", updatedAt: "2025-10-15T14:00:00Z",
    messages: [
      { id: "m-jc-1", sender: "customer", text: "Order #ORD-4220 was cancelled without prior notification. We had already promised the items for our event.", timestamp: "2025-10-15T10:00:00Z", read: true },
      { id: "m-jc-2", sender: "admin",    text: "Hi Jerome, we sincerely apologize for the cancellation without notice. This was due to a supplier-end confirmation delay. We've flagged this internally and will ensure proper notification procedures going forward.", timestamp: "2025-10-15T14:00:00Z", read: true },
    ],
  },
];

export const PROMOTIONS_DATA: StorePromotion[] = [
  {
    id: "sp-001", title: "Summer Discount Sale", description: "Get 20% off all classic jars this summer.",
    promotionType: "Discount", discountValue: 20, startDate: "2026-06-01", endDate: "2026-06-30",
    status: "active", createdAt: new Date().toISOString(), createdBy: "Admin",
  },
  {
    id: "sp-002", title: "Free Shipping Weekend", description: "Free shipping on all orders this weekend.",
    promotionType: "FreeShipping", startDate: "2026-06-07", endDate: "2026-06-08",  // was "Free Shipping"
    status: "active", createdAt: new Date().toISOString(), createdBy: "Admin",
  },
  {
    id: "sp-003", title: "VIP Voucher May", description: "Exclusive voucher for VIP customers.",
    promotionType: "Voucher", voucherCode: "VIP20", startDate: "2026-05-01", endDate: "2026-05-31",
    status: "accomplished", createdAt: new Date().toISOString(), createdBy: "Admin",
  },
  {
    id: "sp-004", title: "BOGO Ube Classic", description: "Buy one get one on all Classic Jars.",
    promotionType: "BuyOneGetOne", startDate: "2026-07-01", endDate: "2026-07-15",  // was "Buy One Get One"
    status: "draft", createdAt: new Date().toISOString(), createdBy: "Admin",
  },
];