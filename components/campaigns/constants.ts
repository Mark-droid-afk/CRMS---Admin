import type { Campaign, CampaignTemplate, CampaignChannel, CampaignRecurrence, PromotionSchedule, CampaignFormData } from "@/components/campaigns/types";
import type { MarketingChannel, PromotionType } from "@/components/types";

export const CAMPAIGN_CHANNELS: MarketingChannel[] = ["email", "in-app"];

export const CAMPAIGN_TEMPLATES: { value: CampaignTemplate; label: string; description: string }[] = [
  { value: "announcement", label: "Announcement", description: "Bold header with a clear call-to-action" },
  { value: "promotional",  label: "Promotional",  description: "Eye-catching offer layout"               },
  { value: "newsletter",   label: "Newsletter",   description: "Multi-section content layout"            },
  { value: "reminder",     label: "Reminder",     description: "Simple reminder format"                  },
];

export const CHANNEL_OPTIONS: { value: CampaignChannel; label: string }[] = [
  { value: "email",  label: "Email"  },
  { value: "in-app", label: "In-App" },
];

export const RECURRENCE_OPTIONS: { value: CampaignRecurrence; label: string }[] = [
  { value: "once",      label: "Send Once" },
  { value: "scheduled", label: "Scheduled" },
  { value: "recurring", label: "Recurring" },
];

export const PROMOTION_OPTIONS: PromotionType[] = ["Flash Sales", "Discount", "Free shipping"];

export const PROMOTION_SCHEDULES: PromotionSchedule[] = [
  { type: "Flash Sales",   startDate: "2025-06-01", endDate: "2025-06-30" },
  { type: "Discount",      startDate: "2025-07-01", endDate: "2025-07-31" },
  { type: "Free shipping", startDate: "2025-06-05", endDate: "2025-06-15" },
];

export const EMPTY_FORM: CampaignFormData = {
  title:       "",
  subject:     "",
  description: "",
  channels:    [],
  recurrence:  "once",
  template:    "announcement",
  promotion:   undefined,
  imageUrl:    "",
  startDate:   "",
  endDate:     "",
};

export const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: "cmp-001", title: "Summer Flash Sale", subject: "48 Hours Only — Up to 60% Off",
    description: "Limited-time flash sale for all premium members.",
    channels: ["email"], status: "active", recurrence: "once", template: "promotional",
    promotion: "Flash Sales", startDate: "2025-06-01", endDate: "2025-06-30",
    createdAt: "2025-05-28", recipients: 12430, openRate: 38.4,
  },
  {
    id: "cmp-002", title: "Weekly Newsletter", subject: "Your Weekly Digest",
    description: "Weekly updates on new products, tips, and community highlights.",
    channels: ["email"], status: "active", recurrence: "recurring",
    // Fixed: full day names instead of abbreviated "monday"
    recurringDays: ["monday"], template: "newsletter",
    startDate: "2025-05-01", endDate: "2025-08-01", createdAt: "2025-04-25",
    recipients: 8920, openRate: 44.1,
  },
  {
    id: "cmp-003", title: "Free Shipping Promo", subject: "Free Shipping This Weekend Only",
    description: "Announce free shipping on all orders above P500.",
    channels: ["in-app"], status: "active", recurrence: "scheduled", template: "announcement",
    promotion: "Free shipping", startDate: "2025-06-05", endDate: "2025-06-07",
    createdAt: "2025-06-01", recipients: 5340, openRate: 61.2,
  },
  {
    id: "cmp-004", title: "Mid-Year Discount Campaign", subject: "Mid-Year Sale is Here",
    description: "Promoting the mid-year discount across all product lines.",
    channels: ["email"], status: "draft", recurrence: "once", template: "promotional",
    promotion: "Discount", startDate: "2025-07-01", endDate: "2025-07-15",
    createdAt: "2025-06-02", recipients: 0,
  },
  {
    id: "cmp-005", title: "App Relaunch Announcement", subject: "We just got better",
    description: "Inform users about the new app features and redesign.",
    channels: ["in-app"], status: "draft", recurrence: "once", template: "announcement",
    startDate: "2025-06-20", endDate: "2025-06-21", createdAt: "2025-06-03", recipients: 0,
  },
  {
    id: "cmp-006", title: "New Year Campaign", subject: "Happy New Year from Us",
    description: "New Year greetings and exclusive offer for loyal customers.",
    channels: ["email"], status: "ended", recurrence: "once", template: "promotional",
    promotion: "Discount", startDate: "2025-01-01", endDate: "2025-01-05",
    createdAt: "2024-12-28", recipients: 14800, openRate: 55.3,
  },
  {
    id: "cmp-007", title: "Valentine's Day Special", subject: "Spread the Love",
    description: "Valentine's Day promotional campaign with exclusive bundles.",
    channels: ["email"], status: "ended", recurrence: "once", template: "promotional",
    promotion: "Flash Sales", startDate: "2025-02-14", endDate: "2025-02-15",
    createdAt: "2025-02-10", recipients: 11200, openRate: 49.7,
  },
];