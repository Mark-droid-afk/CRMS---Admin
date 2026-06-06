// components/types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Root barrel — re-exports every module's types so ALL existing imports like
//   import type { Customer } from "@/components/types"
// continue to work without any changes in consuming files.
// ─────────────────────────────────────────────────────────────────────────────

// ── Customer module ───────────────────────────────────────────────────────────
export type {
  CustomerType,
  CustomerStatus,
  ConcernStatus,
  ConcernType,
  FeedbackRating,
  InteractionChannel,
  OrderStatus,
  Order,
  Interaction,
  Feedback,
  Concern,
  Customer,
  FeedbackEntry,
  CustomerGroup,
  MarketingChannelConfig,
  MarketingChannel,
} from "@/components/customers/types";

// ── Support module ────────────────────────────────────────────────────────────
export type {
  TicketStatus,
  TicketType,
  TicketChannel,
  ChannelFilter,
  GroupFilter,
  TicketMessage,
  SupportTicket,
  MsgAttachment,
  TicketMessageExt,
  PendingAttachment,
} from "@/components/support/types";

// ── Campaigns module ──────────────────────────────────────────────────────────
// Canonical names
export type {
  CampaignChannel,
  CampaignStatus,
  CampaignRecurrence,
  CampaignTemplate,
  CampaignTab,
  Campaign,
  CampaignFormData,
  CreateCampaignPayload,
  CreateCampaignPromotionPayload,
  PromotionSchedule,
  CampaignPromotionType,
  CampaignPromotionStatus,
  CampaignPromotion,
} from "@/components/campaigns/types";

// Backwards-compatible aliases — CampaignModals.tsx, CampaignForm.tsx,
// campaigns/constants.ts and components/data.ts all import these old names:
export type { CampaignPromotionType   as PromotionType           } from "@/components/campaigns/types";
export type { CampaignPromotionStatus as PromotionStatus         } from "@/components/campaigns/types";
export type { CampaignPromotion       as Promotion               } from "@/components/campaigns/types";
export type { CreateCampaignPromotionPayload as CreatePromotionPayload } from "@/components/campaigns/types";

// ── Store Promotions module ───────────────────────────────────────────────────
// Canonical names
export type {
  StorePromotionStatus,
  StorePromotion,
  CreateStorePromotionPayload,
} from "@/components/promotions/types";

// PromotionType from store promotions (e.g. "discount" | "voucher" | ...)
// exported under its own name — does NOT conflict with campaign PromotionType
// above because TypeScript aliases are distinct exports.
export type { PromotionType as StorePromotionVariantType } from "@/components/promotions/types";

// Backwards-compatible alias — PromotionForm.tsx uses CreatePromotionPayload
// to mean the STORE version. Since campaigns also exports CreatePromotionPayload
// above we use a separate alias here; update PromotionForm import if needed:
export type { CreateStorePromotionPayload as CreateStorePromotionPayloadAlias } from "@/components/promotions/types";