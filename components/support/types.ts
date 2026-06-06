// components/support/types.ts

export type TicketStatus  = "unread" | "read" | "open" | "resolved";
export type TicketType    = "inquiry" | "request" | "concern";
export type TicketChannel = "email" | "in-app";

export type ChannelFilter = "all" | "email" | "in-app";
export type GroupFilter   = "all" | "open" | "resolved" | "unread" | "read";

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

export type MsgAttachment = {
  id:      string;
  name:    string;
  type:    "image" | "file";
  dataUrl: string;
};

export type TicketMessageExt = TicketMessage & {
  attachments?: MsgAttachment[];
};

export type PendingAttachment = {
  id:         string;
  file:       File;
  previewUrl: string;
  type:       "image" | "file";
};