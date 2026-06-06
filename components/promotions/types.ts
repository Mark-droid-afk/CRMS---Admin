// components/promotions/types.ts

export type PromotionType =
  | "Discount"
  | "Voucher"
  | "FreeShipping"
  | "BuyOneGetOne"
  | "Cashback";

export type StorePromotionStatus =
  | "draft"
  | "active"
  | "accomplished"
  | "cancelled";

export interface StorePromotion {
  id:              string;
  title:           string;
  description?:    string;
  promotionType:   PromotionType;
  discountValue?:  number;
  voucherCode?:    string;
  startDate?:      string;
  endDate?:        string;
  status:          StorePromotionStatus;
  createdAt:       string;
  createdBy:       string;
  cancelledAt?:    string;
  accomplishedAt?: string;
}

export interface CreateStorePromotionPayload {
  title:          string;
  description?:   string;
  promotionType:  PromotionType;
  discountValue?: number;
  VoucherCode?:   string;
  startDate?:     string;
  endDate?:       string;
  status:         "draft" | "active";
}