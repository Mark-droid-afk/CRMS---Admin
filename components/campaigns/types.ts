// components/campaigns/types.ts

export type CampaignChannel    = "email" | "in-app";
export type CampaignStatus     = "active" | "draft" | "ended" | "scheduled";
export type CampaignRecurrence = "once" | "scheduled" | "recurring";
export type CampaignTemplate   = "announcement" | "promotional" | "newsletter" | "reminder";
export type CampaignTab        = "list" | "drafts" | "history";

// Campaign-level promotion type (different from store StorePromotion)
export type CampaignPromotionType = "Flash Sales" | "Discount" | "Free shipping";

// Marketing channel promotion — used inside campaigns
export type MarketingChannel  =
  | "facebook"
  | "tiktok"
  | "instagram"
  | "email"
  | "in-app"
  | "sms";

export type CampaignPromotionStatus =
  | "draft"
  | "scheduled"
  | "sent"
  | "failed"
  | "running"
  | "stopped";

export interface Campaign {
  id:             string;
  title:          string;
  subject:        string;
  description:    string;
  channels:       CampaignChannel[];
  status:         CampaignStatus;
  recurrence:     CampaignRecurrence;
  template:       CampaignTemplate;
  promotion?:     CampaignPromotionType;
  imageUrl?:      string;
  startDate:      string;
  endDate:        string;
  createdAt:      string;
  recipients:     number;
  openRate?:      number;
  recurringDays?: string[];
}

export interface CampaignPromotion {
  id:                 string;
  campaignId:         string;
  title:              string;
  message:            string;
  channels:           MarketingChannel[];
  targetType:         "all" | "group" | "individual";
  targetGroupIds?:    string[];
  targetCustomerIds?: string[];
  status:             CampaignPromotionStatus;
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

export interface CampaignFormData {
  title:          string;
  subject:        string;
  description:    string;
  channels:       CampaignChannel[];
  recurrence:     CampaignRecurrence;
  recurringDays?: string[];
  template:       CampaignTemplate;
  promotion?:     CampaignPromotionType;
  imageUrl?:      string;
  startDate:      string;
  endDate:        string;
}

export interface CreateCampaignPayload {
  campaignName:         string;
  campaignDescription?: string;
  promotion:            CreateCampaignPromotionPayload;
}

export interface CreateCampaignPromotionPayload {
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

export interface PromotionSchedule {
  type:      CampaignPromotionType;
  startDate: string;
  endDate:   string;
}