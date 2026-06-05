// components/module-crms/types.ts

export type CustomerType   = "vip" | "active" | "inactive" | "lead" | "institutional";
export type CustomerStatus = "active" | "inactive" | "vip";
export type OrderStatus    = "delivered" | "processing" | "refunded" | "cancelled";
export type ConcernStatus  = "pending" | "resolved" | "review";
export type ConcernType    = "Complaint" | "Concern" | "Request" | "Inquiry";
export type DetailTab      = "overview" | "marketing" | "orders";
export type MarketingChannel = "facebook" | "tiktok" | "instagram" | "email" | "in-app" | "sms";
export type PromotionStatus  = "draft" | "scheduled" | "sent" | "failed" | "running" | "stopped";
export type FeedbackRating = 1 | 2 | 3 | 4 | 5;
export type TicketStatus  = "unread" | "read" | "resolved" | "open";
export type TicketType    = "inquiry" | "request" | "concern";
export type TicketChannel = "email" | "in-app";

export interface Order {
  id:      string;
  product: string;
  date:    string;
  amount:  string;
  status:  OrderStatus;
}

export interface Interaction {
  type: string;
  date: string;
  text: string;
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

export interface MarketingChannelConfig {
  id:      MarketingChannel;
  label:   string;
  icon:    string;
  color:   string;
  bgColor: string;
}

export interface CustomerGroup {
  id:    string;
  name:  string;
  count: number;
}

export interface Campaign {
  id:          string;
  name:        string;
  description?: string;
  createdAt:   string;
  createdBy:   string;
  promotions:  Promotion[];
}

export interface Promotion {
  id:                 string;
  campaignId:         string;         
  title:              string;
  message:            string;
  channels:           MarketingChannel[];
  targetType:         "all" | "group" | "individual";
  targetGroupIds?:    string[];
  targetCustomerIds?: string[];
  status:             PromotionStatus;
  scheduledAt?:       string;
  scheduledEnd?:      string;
  recurringDays?:     string[];
  sentAt?:            string;
  stoppedAt?:         string;
  isRecurring?:       boolean;
  createdAt:          string;
  createdBy:          string;
  recipientCount?:    number;
  imageUrl?:          string;
}

export interface CreatePromotionPayload {
  title:              string;
  message:            string;
  channels:           MarketingChannel[];
  targetType:         "all" | "group" | "individual";
  targetGroupIds?:    string[];
  targetCustomerIds?: string[];
  scheduledAt?:       string;
  scheduledEnd?:      string;
  recurringDays?:     string[];
  status?:            "draft" | "scheduled" | "sent";
  imageUrl?:          string;
}

export interface CreateCampaignPayload {
  campaignName:        string;
  campaignDescription?: string;
  promotion:           CreatePromotionPayload;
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

export interface TicketMessage {
  id:        string;
  sender:    "customer" | "admin";
  text:      string;
  timestamp: string;
  read:      boolean;
}

export interface SupportTicket {
  id:           string;
  customerId:   number;
  customerName: string;
  initials:     string;
  avatarIndex:  number;
  subject:      string;
  type:         TicketType;
  channel:      TicketChannel;
  status:       TicketStatus;
  createdAt:    string;
  updatedAt:    string;
  messages:     TicketMessage[];
}