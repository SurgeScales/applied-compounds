export interface NewsletterSubscription {
  email: string;
  userId?: string;
  source?: "footer" | "banner" | "subscribe-save" | "email-resubscribe" | "catalog-promo";
  productSlug?: string;
  createdAt: Date;
}

export const NEWSLETTER_STORAGE_KEY = "applied-compounds_newsletter_email";

export type NewsletterMessageType =
  | "announcement"
  | "promotion"
  | "marketing"
  | "product_update"
  | "research";

export const NEWSLETTER_MESSAGE_TYPES: NewsletterMessageType[] = [
  "announcement",
  "promotion",
  "marketing",
  "product_update",
  "research",
];

export const MESSAGE_TYPE_META: Record<
  NewsletterMessageType,
  { label: string; badge: string; accent: string; description: string }
> = {
  announcement: {
    label: "Announcement",
    badge: "ANNOUNCEMENT",
    accent: "#33ccbc",
    description: "General updates, policy changes, or operational notices.",
  },
  promotion: {
    label: "Promo & Discount Code",
    badge: "PROMOTION",
    accent: "#33ccbc",
    description: "Subscribe & Save offers, limited-time codes, and pricing.",
  },
  marketing: {
    label: "Marketing",
    badge: "MARKETING",
    accent: "#33ccbc",
    description: "Campaigns, featured materials, and brand messaging.",
  },
  product_update: {
    label: "Product Update",
    badge: "PRODUCT UPDATE",
    accent: "#33ccbc",
    description: "New lots, restocks, COA releases, and catalog changes.",
  },
  research: {
    label: "Research Insight",
    badge: "RESEARCH",
    accent: "#33ccbc",
    description: "Documentation highlights, lab notes, and research resources.",
  },
};

export interface NewsletterBroadcastPayload {
  messageType: NewsletterMessageType;
  subject: string;
  preheader?: string;
  headline: string;
  body: string;
  promoCode?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface NewsletterBroadcastRecord extends NewsletterBroadcastPayload {
  sentBy: string;
  sentByName: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  failures: { email: string; error: string }[];
  isTest: boolean;
  createdAt: Date;
}
