// components/customers/types.ts

export type CustomerType     = "vip" | "active" | "inactive" | "lead" | "institutional";
export type CustomerStatus   = "active" | "inactive" | "suspended";
export type ConcernStatus    = "pending" | "resolved" | "review";
export type ConcernType      = "Complaint" | "Concern" | "Request" | "Inquiry";
export type FeedbackRating   = 1 | 2 | 3 | 4 | 5;
export type InteractionChannel =
  | "email"
  | "sms"
  | "facebook"
  | "instagram"
  | "tiktok"
  | "in-app"
  | "phone"
  | "other";

export interface Order {
  id:      string;
  product: string;
  date:    string;
  amount:  string;
  status:  OrderStatus;
}

export type OrderStatus = "delivered" | "processing" | "refunded" | "cancelled";

export interface Interaction {
  type:     string;
  date:     string;
  text:     string;
  title?:   string;
  channel?: InteractionChannel;
  sentAt?:  string;
}

export interface Feedback {
  stars: number;
  text:  string;
  date:  string;
}

export interface Concern {
  type:          ConcernType;
  subject:       string;
  detail:        string;
  status:        ConcernStatus;
  date:          string;
  id?:           string;
  customerId?:   number;
  customerName?: string;
}

export interface Customer {
  id:           number;
  firstname:    string;
  lastname:     string;
  initials:     string;
  email:        string;
  phone:        string;
  type:         CustomerType;
  status:       CustomerStatus;
  location:     string;
  created:      string;
  avatarIndex:  number;
  orders:       Order[];
  interactions: Interaction[];
  feedback:     Feedback[];
  totalSpend:   string;
  totalOrders:  number;
  openTickets:  number;
  concerns?:    Concern[];
  notes?:       string;
}

export interface FeedbackEntry {
  id:           string;
  customerId:   number;
  customerName: string;
  product:      string;
  rating:       FeedbackRating;
  comment:      string;
  date:         string;
  anonymous?:   boolean;
}

export interface CustomerGroup {
  id:    string;
  name:  string;
  count: number;
}

export interface MarketingChannelConfig {
  id:      MarketingChannel;
  label:   string;
  icon:    string;
  color:   string;
  bgColor: string;
}

export type MarketingChannel =
  | "facebook"
  | "tiktok"
  | "instagram"
  | "email"
  | "in-app"
  | "sms";