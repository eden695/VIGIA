export type StudioTab = 'dashboard' | 'editor' | 'visuals' | 'marketing' | 'export';

export type DiagramType = 'process' | 'matrix' | 'pyramid' | 'timeline' | 'comparison' | 'metrics';

export interface PedagogicalDiagramItem {
  label: string;
  detail: string;
  metric: string;
}

export interface PedagogicalDiagram {
  id: string;
  type: DiagramType;
  title: string;
  caption: string;
  sectionIndex: number;
  items: PedagogicalDiagramItem[];
}

export interface MediaAsset {
  id: string;
  title: string;
  category: 'entrepreneur' | 'team' | 'wellness' | 'finance' | 'creator' | 'custom';
  description: string;
  src: string;
  aspect: 'portrait' | 'landscape' | 'square';
  isCustom?: boolean;
}

export interface BookSection {
  id: string;
  title: string;
  focus: string;
  content: string;
  callout: string;
  imageId?: string;
  imageCaption?: string;
}

export interface BookChapter {
  id: string;
  number: number;
  title: string;
  objective: string;
  intro: string;
  recommendedPhotoCategory: string;
  imageId?: string;
  diagram?: PedagogicalDiagram;
  sections: BookSection[];
  keyTakeaways: string[];
  practicalExercise: string;
  status: 'outline' | 'generating' | 'written';
}

export interface CoherenceBible {
  title: string;
  subtitle: string;
  authorName: string;
  corePromise: string;
  targetAudience: string;
  toneOfVoice: string;
  uniqueMechanism: string;
  keyFiguresAndStats: string[];
  keywords: string[];
  offerPrice: string;
  ctaText: string;
  primaryPlatform: string;
}

export interface CommercialTitleOption {
  title: string;
  subtitle: string;
  angle: string;
}

export interface MarketingPitch {
  avatarSummary: string;
  painPoints: string[];
  aidaPromise: string;
  keyBenefits: string[];
  objections: { objection: string; answer: string }[];
  bonusStack: string[];
  guarantee: string;
}

export interface MarketingKit {
  commercialTitles: CommercialTitleOption[];
  salesDescription: string;
  hookHeadline: string;
  subHook: string;
  marketingPitch: MarketingPitch;
}

export interface CoverStyleConfig {
  theme: 'obsidian-gold' | 'ivory-terracotta' | 'cobalt-edition' | 'emerald-atelier';
  coverImageId: string;
  badgeText: string;
  editionLabel: string;
  promo16x9ImageId: string;
  promo9x16ImageId: string;
  promoHook: string;
  promoCta: string;
  promoBenefits: string[];
}

export interface PlatformAdaptation {
  id: string;
  platform: string;
  formatLabel: string;
  headline: string;
  subheadline: string;
  bodyCopy: string;
  bulletPoints: string[];
  hashtagsOrTags: string[];
  videoOrSlideBeat: { step: string; visual: string; spokenOrText: string }[];
  cta: string;
  createdAt: number;
}

export interface VideoSceneSpec {
  title: string;
  subtitle: string;
  badge: string;
}

export interface PromoVideoAsset {
  id: string;
  title: string;
  format: '16:9' | '9:16';
  voiceoverScript: string;
  scenes: VideoSceneSpec[];
  audioBase64?: string;
  videoUrl?: string;
  mimeType?: string;
  durationSec?: number;
  createdAt: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actionSummary?: string;
  timestamp: number;
}

export interface EbookProject {
  id: string;
  createdAt: number;
  updatedAt: number;
  topic: string;
  bible: CoherenceBible;
  preface: string;
  conclusion: string;
  chapters: BookChapter[];
  marketing: MarketingKit;
  cover: CoverStyleConfig;
  customImages: MediaAsset[];
  adaptations: PlatformAdaptation[];
  videos: PromoVideoAsset[];
  assistantHistory: AssistantMessage[];
}

export interface PageMapEntry {
  id: string;
  kind: 'cover' | 'copyright' | 'toc' | 'preface' | 'chapter' | 'section' | 'conclusion';
  label: string;
  chapterNumber?: number;
  chapterId?: string;
  sectionId?: string;
  startPage: number;
  endPage: number;
  pageCount: number;
  wordCount: number;
}

export interface PaginationSummary {
  totalPages: number;
  totalWords: number;
  tocPages: number;
  meetsMinimum70: boolean;
  pagesRemainingTo70: number;
  entries: PageMapEntry[];
  chapterStartPages: Record<string, number>;
  sectionStartPages: Record<string, number>;
}
