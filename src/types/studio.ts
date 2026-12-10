export type ContentLength = 'short' | 'medium' | 'long';

export type BrandSourceType = 'pdf' | 'image' | 'google_doc' | 'website' | 'text';

export const FIELD_LIMITS = {
  brandName: 120,
  industry: 100,
  brandStory: 3000,
  targetAudience: 1000,
  productsAndUsp: 4000,
  pricingAndOffers: 2000,
  contactAndCta: 1000,
  voiceGuidelines: 1500,
  maxBrandHashtags: 20,
  maxContentHashtags: 25,
  hashtagMaxLength: 60,
  title: 200,
  topic: 500,
  platform: 60,
  writingStyle: 80,
  tone: 80,
  hook: 600,
  body: 15000,
  cta: 1000,
  sourceTitle: 200,
  sourceUrl: 2000,
  fileName: 255,
  mimeType: 100,
  maxFileSizeBytes: 15728640,
  maxUploadBytes: 10485760,
  sourceSummary: 1000,
  extractedContent: 15000,
  calendarNotes: 1000,
} as const;

export interface BrandProfileInput {
  brandName: string;
  industry: string;
  brandStory: string;
  targetAudience: string;
  productsAndUsp: string;
  pricingAndOffers: string;
  contactAndCta: string;
  voiceGuidelines: string;
  defaultHashtags: string[];
}

export interface BrandProfile extends BrandProfileInput {
  id: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BrandSourceInput {
  sourceType: BrandSourceType;
  title: string;
  sourceUrl: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  summary: string;
  extractedContent: string;
}

export interface BrandSource extends BrandSourceInput {
  id: string;
  ownerId: string;
  brandProfileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExtractedSourceResult {
  title: string;
  summary: string;
  extractedContent: string;
  suggestedFields?: Partial<BrandProfileInput>;
}

export interface DraftContentResult {
  title: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
  writerNote?: string;
}

export interface GeneratedContent extends DraftContentResult {
  id: string;
  ownerId: string;
  brandProfileId: string;
  brandNameSnapshot: string;
  title: string;
  topic: string;
  platform: string;
  writingStyle: string;
  tone: string;
  length: ContentLength;
  isFavorite: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TopicIdea {
  topic: string;
  angle: string;
  recommendedStyle: string;
}

export type CalendarStatus = 'idea' | 'draft' | 'ready' | 'published';

export interface CalendarEntryInput {
  brandProfileId: string;
  brandNameSnapshot: string;
  scheduledDate: string;
  title: string;
  topic: string;
  platform: string;
  writingStyle: string;
  status: CalendarStatus;
  notes: string;
  linkedContentId: string;
}

export interface CalendarEntry extends CalendarEntryInput {
  id: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarPlanItem {
  scheduledDate: string;
  title: string;
  topic: string;
  platform: string;
  writingStyle: string;
  notes: string;
}

export interface WritingStyleProfileInput {
  profileName: string;
  authorBio: string;
  toneAndCadence: string;
  sampleTexts: string;
}

export interface WritingStyleProfile extends WritingStyleProfileInput {
  id: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WritingStyleSourceInput {
  sourceType: BrandSourceType;
  title: string;
  sourceUrl: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  summary: string;
  extractedContent: string;
}

export interface WritingStyleSource extends WritingStyleSourceInput {
  id: string;
  ownerId: string;
  styleProfileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StudioTab = 'home' | 'studio' | 'brands' | 'style' | 'calendar' | 'library';

export function formatBrandOptionLabel(name: string, maxLength = 32): string {
  const clean = (name || '').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}
