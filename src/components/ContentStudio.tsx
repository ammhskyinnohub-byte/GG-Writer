import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  BookmarkCheck,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  Copy,
  Crown,
  Edit3,
  Eye,
  Feather,
  FileText,
  Film,
  Flame,
  Hash,
  Heart,
  HelpCircle,
  Instagram,
  Lightbulb,
  Megaphone,
  MessageCircle,
  Minimize2,
  PenTool,
  Plus,
  Save,
  Share2,
  Sliders,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  CURATED_HASHTAG_PRESETS,
  LENGTH_OPTIONS,
  PLATFORM_OPTIONS,
  TONE_OPTIONS,
  WRITING_STYLE_OPTIONS,
} from '../constants/writerOptions';
import { postApiJson } from '../lib/api';
import { GenerationLoadingCanvas } from './GenerationLoadingCanvas';
import {
  formatBrandOptionLabel,
  type BrandProfile,
  type BrandSource,
  type CalendarEntry,
  type ContentLength,
  type DraftContentResult,
  type GeneratedContent,
  type TopicIdea,
  type WritingStyleProfile,
  type WritingStyleSource,
} from '../types/studio';

interface ContentStudioProps {
  brands: BrandProfile[];
  selectedBrandId: string;
  brandSources: BrandSource[];
  styleProfiles: WritingStyleProfile[];
  selectedStyleId: string;
  styleSources: WritingStyleSource[];
  onSelectBrand: (id: string) => void;
  onSelectStyle: (id: string) => void;
  onGoToBrands: () => void;
  onGoToStyle: () => void;
  onSaveContent: (payload: {
    brandProfileId: string;
    brandNameSnapshot: string;
    topic: string;
    platform: string;
    writingStyle: string;
    tone: string;
    length: ContentLength;
    draft: DraftContentResult;
    existingContentId?: string;
    calendarEntryId?: string;
  }) => Promise<string | void>;
  loadedContent: GeneratedContent | null;
  onClearLoadedContent: () => void;
  loadedCalendarBrief?: CalendarEntry | null;
  onClearLoadedCalendarBrief?: () => void;
  quickPromptRequest?: { id: number; prompt: string } | null;
  onClearQuickPromptRequest?: () => void;
  isSignedIn: boolean;
  onRequestSignIn: () => void;
}

function getPlatformIcon(id: string) {
  switch (id) {
    case 'Facebook Post':
      return Share2;
    case 'TikTok / Reels Script':
      return Film;
    case 'Instagram Caption':
      return Instagram;
    case 'Sales Ad Copy':
      return Megaphone;
    case 'Blog / Long Article':
      return FileText;
    default:
      return Share2;
  }
}

function getStyleIcon(id: string) {
  switch (id) {
    case 'Storytelling':
      return BookOpen;
    case 'AIDA Sales':
      return TrendingUp;
    case 'Educational':
      return Lightbulb;
    case 'Hook & Punchy':
      return Zap;
    case 'Problem-Solution':
      return HelpCircle;
    case 'Poetic & Emotional':
      return Feather;
    default:
      return Feather;
  }
}

function getToneIcon(id: string) {
  switch (id) {
    case 'Friendly & Warm':
      return Heart;
    case 'Professional & Trustworthy':
      return Briefcase;
    case 'Witty & Playful':
      return Smile;
    case 'Luxury & Sophisticated':
      return Crown;
    case 'Urgent / FOMO':
      return Flame;
    case 'Inspiring & Motivational':
      return Sun;
    default:
      return MessageCircle;
  }
}

export function ContentStudio({
  brands,
  selectedBrandId,
  brandSources,
  styleProfiles,
  selectedStyleId,
  styleSources,
  onSelectBrand,
  onSelectStyle,
  onGoToBrands,
  onGoToStyle,
  onSaveContent,
  loadedContent,
  onClearLoadedContent,
  loadedCalendarBrief,
  onClearLoadedCalendarBrief,
  quickPromptRequest,
  onClearQuickPromptRequest,
  isSignedIn,
  onRequestSignIn,
}: ContentStudioProps) {
  const activeBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) || null,
    [brands, selectedBrandId]
  );
  const activeStyle = useMemo(
    () => styleProfiles.find((p) => p.id === selectedStyleId) || null,
    [styleProfiles, selectedStyleId]
  );

  const workspaceTopRef = useRef<HTMLDivElement | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'setup' | 'result'>('setup');

  const [platform, setPlatform] = useState(PLATFORM_OPTIONS[0].id);
  const [writingStyle, setWritingStyle] = useState(WRITING_STYLE_OPTIONS[0].id);
  const [tone, setTone] = useState(TONE_OPTIONS[0].id);
  const [length, setLength] = useState<ContentLength>('medium');
  const [topic, setTopic] = useState('');
  const [extraBrief, setExtraBrief] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagInput, setHashtagInput] = useState('');
  const [autoGenerateHashtags, setAutoGenerateHashtags] = useState(true);
  const [includeContactCta, setIncludeContactCta] = useState(true);

  const [draft, setDraft] = useState<DraftContentResult | null>(null);
  const [savedContentId, setSavedContentId] = useState<string | undefined>(undefined);
  const [activeCalendarEntryId, setActiveCalendarEntryId] = useState<string | undefined>(undefined);
  const [isEditingDraft, setIsEditingDraft] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isSuggestingTopics, setIsSuggestingTopics] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);
  const [customRefineInput, setCustomRefineInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const estimatedGenerationSec = useMemo(() => {
    const base = length === 'short' ? 6 : length === 'long' ? 13 : 9;
    const brandWeight = (activeBrand ? 2 : 0) + Math.min(4, brandSources.length);
    const styleWeight = (activeStyle ? 2 : 0) + Math.min(5, styleSources.length);
    const briefWeight = extraBrief.trim().length > 60 ? 1 : 0;
    return Math.min(24, base + brandWeight + styleWeight + briefWeight);
  }, [activeBrand, activeStyle, brandSources.length, extraBrief, length, styleSources.length]);

  const estimatedRefineSec = useMemo(() => {
    const base = length === 'long' ? 7 : 5;
    return base + (activeStyle ? 1 : 0);
  }, [activeStyle, length]);

  useEffect(() => {
    if (activeBrand?.defaultHashtags?.length && !loadedContent) {
      setHashtags(activeBrand.defaultHashtags);
    }
  }, [activeBrand?.id, loadedContent]);

  useEffect(() => {
    if (!loadedContent) return;
    if (loadedContent.brandProfileId) {
      onSelectBrand(loadedContent.brandProfileId);
    }
    setPlatform(loadedContent.platform || PLATFORM_OPTIONS[0].id);
    setWritingStyle(loadedContent.writingStyle || WRITING_STYLE_OPTIONS[0].id);
    setTone(loadedContent.tone || TONE_OPTIONS[0].id);
    setLength(loadedContent.length || 'medium');
    setTopic(loadedContent.topic || '');
    setHashtags(loadedContent.hashtags || []);
    setDraft({
      title: loadedContent.title,
      hook: loadedContent.hook,
      body: loadedContent.body,
      cta: loadedContent.cta,
      hashtags: loadedContent.hashtags || [],
    });
    setSavedContentId(loadedContent.id);
    setActiveCalendarEntryId(undefined);
    setIsEditingDraft(false);
    setMobilePanel('result');
    setStatusMessage({
      type: 'success',
      text: 'Library မှ Content ကို ဖွင့်ပြီးပါပြီ။',
    });
    onClearLoadedContent();
  }, [loadedContent, onClearLoadedContent, onSelectBrand]);

  useEffect(() => {
    if (!loadedCalendarBrief) return;
    if (loadedCalendarBrief.brandProfileId) {
      onSelectBrand(loadedCalendarBrief.brandProfileId);
    }
    if (loadedCalendarBrief.platform) {
      setPlatform(loadedCalendarBrief.platform);
    }
    if (loadedCalendarBrief.writingStyle) {
      const matched = WRITING_STYLE_OPTIONS.find(
        (s) => s.id.toLowerCase() === loadedCalendarBrief.writingStyle.toLowerCase()
      );
      if (matched) setWritingStyle(matched.id);
    }
    setTopic(loadedCalendarBrief.topic || loadedCalendarBrief.title || '');
    setExtraBrief(loadedCalendarBrief.notes || '');
    setActiveCalendarEntryId(loadedCalendarBrief.id);
    setDraft(null);
    setSavedContentId(undefined);
    setMobilePanel('setup');
    setStatusMessage({
      type: 'success',
      text: `Calendar (${loadedCalendarBrief.scheduledDate}) အချက်အလက်ကို ဖြည့်သွင်းပြီးပါပြီ။`,
    });
    onClearLoadedCalendarBrief?.();
  }, [loadedCalendarBrief, onClearLoadedCalendarBrief, onSelectBrand]);

  const scrollToWorkspaceTopOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      workspaceTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const runGeneration = useCallback(
    async (overrideTopic?: string) => {
      const finalTopic = (overrideTopic ?? topic).trim();
      if (!finalTopic) {
        setStatusMessage({
          type: 'error',
          text: 'အကြောင်းအရာ (Topic) ထည့်ပေးပါ။',
        });
        return;
      }

      setStatusMessage(null);
      setIsGenerating(true);
      setSavedContentId(undefined);
      setIsEditingDraft(false);
      setMobilePanel('result');
      scrollToWorkspaceTopOnMobile();

      try {
        const data = await postApiJson<DraftContentResult>('/api/content/generate', {
          brandProfile: activeBrand,
          brandSources,
          writingStyleProfile: activeStyle,
          writingStyleSources: styleSources,
          platform,
          writingStyle,
          tone,
          topic: finalTopic,
          extraBrief: extraBrief.trim(),
          length,
          hashtags,
          autoGenerateHashtags,
          includeContactCta,
        });

        setDraft({
          title: data.title || finalTopic,
          hook: data.hook || '',
          body: data.body || '',
          cta: data.cta || '',
          hashtags: Array.isArray(data.hashtags) ? data.hashtags : hashtags,
          writerNote: data.writerNote || '',
        });
      } catch (err) {
        setStatusMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Content ဖန်တီးမှု မအောင်မြင်ပါ။',
        });
      } finally {
        setIsGenerating(false);
      }
    },
    [
      activeBrand,
      activeStyle,
      autoGenerateHashtags,
      brandSources,
      extraBrief,
      hashtags,
      includeContactCta,
      length,
      platform,
      styleSources,
      tone,
      topic,
      writingStyle,
    ]
  );

  useEffect(() => {
    if (!quickPromptRequest) return;
    setTopic(quickPromptRequest.prompt);
    void runGeneration(quickPromptRequest.prompt);
    onClearQuickPromptRequest?.();
  }, [quickPromptRequest, onClearQuickPromptRequest, runGeneration]);

  const addHashtag = (rawTag: string) => {
    const cleaned = rawTag.trim().replace(/\s+/g, '');
    if (!cleaned) return;
    const normalized = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (hashtags.length >= 25) return;
    if (!hashtags.includes(normalized)) {
      setHashtags((prev) => [...prev, normalized]);
    }
  };

  const removeHashtag = (tag: string) => {
    setHashtags((prev) => prev.filter((t) => t !== tag));
  };

  const handleRefine = async (refineAction: string, customInstruction = '') => {
    if (!draft) return;
    setIsRefining(true);
    setStatusMessage(null);

    try {
      const data = await postApiJson<DraftContentResult>('/api/content/refine', {
        brandProfile: activeBrand,
        brandSources,
        writingStyleProfile: activeStyle,
        writingStyleSources: styleSources,
        currentDraft: draft,
        refineAction,
        customInstruction,
        writingStyle,
        tone,
        length,
      });

      setDraft({
        title: data.title || draft.title,
        hook: data.hook || '',
        body: data.body || '',
        cta: data.cta || '',
        hashtags: Array.isArray(data.hashtags) ? data.hashtags : draft.hashtags,
        writerNote: data.writerNote || '',
      });
      setCustomRefineInput('');
      setStatusMessage({
        type: 'success',
        text: 'စာသားကို ပြင်ဆင်ပြီးပါပြီ။',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ပြန်လည်ပြင်ဆင်မှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsRefining(false);
    }
  };

  const handleSuggestTopics = async () => {
    setIsSuggestingTopics(true);
    setStatusMessage(null);
    try {
      const data = await postApiJson<{ ideas?: TopicIdea[] }>('/api/brand/suggest-topics', {
        brandProfile: activeBrand,
        brandSources,
      });
      setTopicIdeas(Array.isArray(data.ideas) ? data.ideas : []);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Topic Idea ရှာဖွေမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsSuggestingTopics(false);
    }
  };

  const compiledFullText = useMemo(() => {
    if (!draft) return '';
    const sections = [
      draft.hook?.trim(),
      draft.body?.trim(),
      draft.cta?.trim(),
      draft.hashtags?.length ? draft.hashtags.join(' ') : '',
    ].filter(Boolean);
    return sections.join('\n\n');
  }, [draft]);

  const charCount = compiledFullText.length;

  const handleCopyAll = async () => {
    if (!compiledFullText) return;
    try {
      await navigator.clipboard.writeText(compiledFullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage({ type: 'error', text: 'Clipboard သို့ ကူးယူ၍ မရပါ။' });
    }
  };

  const handleSaveToLibrary = async () => {
    if (!draft) return;
    if (!isSignedIn) {
      onRequestSignIn();
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);
    try {
      const newId = await onSaveContent({
        brandProfileId: activeBrand?.id || '',
        brandNameSnapshot: activeBrand?.brandName || 'General Content',
        topic: topic.trim() || draft.title,
        platform,
        writingStyle,
        tone,
        length,
        draft,
        existingContentId: savedContentId,
        calendarEntryId: activeCalendarEntryId,
      });
      if (newId) {
        setSavedContentId(newId);
      }
      setStatusMessage({
        type: 'success',
        text: savedContentId ? 'Update သိမ်းဆည်းပြီးပါပြီ။' : 'Library ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div ref={workspaceTopRef} className="max-w-[1380px] mx-auto px-4 sm:px-8 py-5 sm:py-8">
      {/* Mobile-only Studio Switcher */}
      <div className="lg:hidden mb-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-200/70 dark:bg-[#141322] rounded-xl border border-zinc-200 dark:border-white/[0.1]">
          <button
            type="button"
            onClick={() => setMobilePanel('setup')}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mobilePanel === 'setup'
                ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white font-semibold shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Setup</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel('result')}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mobilePanel === 'result'
                ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white font-semibold shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ရလဒ်{draft ? ' (1)' : ''}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN: Nocturnal Sleek Writer Controls */}
        <section
          className={`${
            mobilePanel === 'setup' ? 'block' : 'hidden lg:block'
          } lg:col-span-5 bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] space-y-5`}
        >
          {/* 1. Topic Prompt Container (Top framed input like reference) */}
          <div className="space-y-2.5 pb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="topicInput"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
              >
                <FileText className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
                <span>Topic *</span>
              </label>
              <button
                type="button"
                onClick={handleSuggestTopics}
                disabled={isSuggestingTopics}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#B83324] dark:text-[#FF7A73] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSuggestingTopics ? 'ရှာနေသည်...' : 'Topic Idea'}</span>
              </button>
            </div>
            <textarea
              id="topicInput"
              rows={2}
              maxLength={500}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="ဥပမာ - Weekend Promotion / ပစ္စည်းသစ် မိတ်ဆက်..."
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D] leading-relaxed"
            />

            {topicIdeas.length > 0 && (
              <div className="divide-y divide-zinc-200/80 dark:divide-white/[0.07] border border-zinc-200 dark:border-white/[0.1] rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] overflow-hidden">
                {topicIdeas.map((idea, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setTopic(idea.topic);
                      const matchedStyle = WRITING_STYLE_OPTIONS.find(
                        (s) =>
                          s.id.toLowerCase() === idea.recommendedStyle.toLowerCase() ||
                          idea.recommendedStyle.toLowerCase().includes(s.id.toLowerCase())
                      );
                      if (matchedStyle) setWritingStyle(matchedStyle.id);
                    }}
                    className="w-full text-left p-2.5 min-h-[44px] hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-relaxed">
                      {idea.topic}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {idea.angle} · {idea.recommendedStyle}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              value={extraBrief}
              onChange={(e) => setExtraBrief(e.target.value)}
              placeholder="ထပ်ဖြည့်ချက် (Optional)"
              className="w-full min-h-[40px] px-3.5 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-200 dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
            />
          </div>

          {/* 2. Brand Data */}
          <div className="pb-4 border-b border-zinc-200/80 dark:border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="brandSelect"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
              >
                <Building2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                <span>Brand Data</span>
              </label>
              <button
                type="button"
                onClick={onGoToBrands}
                className="text-xs font-medium text-[#B83324] dark:text-[#FF7A73] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {brands.length > 0 ? 'စီမံမည်' : '+ Brand ထည့်'}
              </button>
            </div>

            <select
              id="brandSelect"
              value={selectedBrandId}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="w-full max-w-full truncate min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
            >
              <option value="">General (Brand မရွေး)</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {formatBrandOptionLabel(brand.brandName)}
                </option>
              ))}
            </select>

            {activeBrand && brandSources.length > 0 && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Sources ({brandSources.length}): {brandSources.map((s) => s.title).join(' · ')}
              </p>
            )}
          </div>

          {/* 2b. Writer Writing Style (Independent from Brand Data) */}
          <div className="pb-4 border-b border-zinc-200/80 dark:border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="writerStyleSelect"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
              >
                <PenTool className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
                <span>Writing Style Profile (ကိုယ်ပိုင်ရေးဟန်)</span>
              </label>
              <button
                type="button"
                onClick={onGoToStyle}
                className="text-xs font-medium text-[#B83324] dark:text-[#FF7A73] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {styleProfiles.length > 0 ? 'စီမံမည်' : '+ Style ထည့်'}
              </button>
            </div>

            <select
              id="writerStyleSelect"
              value={selectedStyleId}
              onChange={(e) => onSelectStyle(e.target.value)}
              className="w-full max-w-full truncate min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
            >
              <option value="">Default AI Voice (သီးသန့် Style မရွေး)</option>
              {styleProfiles.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {formatBrandOptionLabel(prof.profileName)}
                </option>
              ))}
            </select>

            {activeStyle && styleSources.length > 0 && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Samples ({styleSources.length}): {styleSources.map((s) => s.title).join(' · ')}
              </p>
            )}
          </div>

          {/* 3. Platform */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Share2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>Platform</span>
            </label>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((opt) => {
                const Icon = getPlatformIcon(opt.id);
                const active = platform === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlatform(opt.id)}
                    className={`inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[42px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-[#E2342D]/12 dark:bg-[#E2342D]/20 text-zinc-950 dark:text-white border-[#E2342D] font-semibold'
                        : 'bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.1] hover:border-zinc-400 dark:hover:border-white/25'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#E2342D]' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Writing Style (1px outlined chips with red active highlight) */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Feather className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>Writing Style</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {WRITING_STYLE_OPTIONS.map((opt) => {
                const Icon = getStyleIcon(opt.id);
                const active = writingStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWritingStyle(opt.id)}
                    className={`inline-flex items-center gap-2 px-3 min-h-[44px] sm:min-h-[40px] text-left rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E2342D]/12 dark:bg-[#E2342D]/20 border-[#E2342D] text-zinc-950 dark:text-white font-semibold'
                        : 'bg-[#F8F7F5] dark:bg-[#0D0C18] border-zinc-200 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-white/25'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#E2342D]' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Tone */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Sliders className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>Tone &amp; Style</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TONE_OPTIONS.map((opt) => {
                const Icon = getToneIcon(opt.id);
                const active = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3 py-2 text-left rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E2342D]/12 dark:bg-[#E2342D]/20 border-[#E2342D] text-zinc-950 dark:text-white font-semibold'
                        : 'bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.1] hover:border-zinc-400 dark:hover:border-white/25'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#E2342D]' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Length */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <AlignLeft className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>Length</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 dark:bg-[#0D0C18] rounded-xl border border-zinc-200/90 dark:border-white/[0.1]">
              {LENGTH_OPTIONS.map((opt) => {
                const active = length === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLength(opt.id)}
                    className={`min-h-[44px] py-1.5 px-2 text-center rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className="block text-xs font-semibold whitespace-nowrap">{opt.myanmarLabel}</span>
                    <span className="block text-[10px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                      {opt.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Hashtags (#) */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-200/80 dark:border-white/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="studioHashtagInput"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
              >
                <Hash className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                <span>Hashtags</span>
              </label>
              {activeBrand && activeBrand.defaultHashtags?.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    activeBrand.defaultHashtags.forEach((t) => addHashtag(t));
                  }}
                  className="text-[11px] font-medium text-[#B83324] dark:text-[#FF7A73] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + Brand #
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                id="studioHashtagInput"
                type="text"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHashtag(hashtagInput);
                    setHashtagInput('');
                  }
                }}
                placeholder="#tag"
                className="flex-1 min-h-[42px] sm:min-h-[38px] px-3.5 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
              />
              <button
                type="button"
                aria-label="Add hashtag"
                onClick={() => {
                  addHashtag(hashtagInput);
                  setHashtagInput('');
                }}
                className="inline-flex items-center justify-center w-11 min-h-[42px] sm:min-h-[38px] text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-[#1E1C30] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-200 dark:hover:bg-white/[0.1] transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hashtags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => removeHashtag(tag)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-[#1E1C30] border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-300 transition-colors cursor-pointer"
                  >
                    <span>{tag}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {CURATED_HASHTAG_PRESETS.filter((t) => !hashtags.includes(t))
                .slice(0, 5)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => addHashtag(preset)}
                    className="px-2 py-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 bg-white dark:bg-[#0D0C18] border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:border-zinc-400 dark:hover:border-white/25 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <label className="flex items-center gap-2 min-h-[34px] text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateHashtags}
                  onChange={(e) => setAutoGenerateHashtags(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 dark:border-white/20 text-[#E2342D] focus:ring-[#E2342D]"
                />
                <span>AI # ထပ်ဖြည့်</span>
              </label>
              <label className="flex items-center gap-2 min-h-[34px] text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContactCta}
                  onChange={(e) => setIncludeContactCta(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 dark:border-white/20 text-[#E2342D] focus:ring-[#E2342D]"
                />
                <span>Brand CTA ထည့်</span>
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void runGeneration()}
              disabled={isGenerating}
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#FF564F] via-[#E2342D] to-[#C8231C] rounded-2xl shadow-[0_12px_28px_-6px_rgba(226,52,45,0.48)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>{isGenerating ? 'ရေးသားနေသည်...' : 'Generate · Content ရေးပေးပါ'}</span>
            </button>
            <p className="text-center text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              ခန့်မှန်းကြာချိန် ~ {Math.max(4, estimatedGenerationSec - 2)}–{estimatedGenerationSec + 3} စက္ကန့်
            </p>
          </div>
        </section>

        {/* RIGHT COLUMN: Sleek Nocturnal Output Canvas */}
        <section
          className={`${
            mobilePanel === 'result' ? 'block' : 'hidden lg:block'
          } lg:col-span-7 space-y-4 lg:sticky lg:top-24`}
        >
          {/* Mobile Back to Setup Bar */}
          <div className="lg:hidden flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobilePanel('setup')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Setup</span>
            </button>
            {draft && (
              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {charCount} chars
              </span>
            )}
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {!draft && !isGenerating ? (
            <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)]">
              <div className="relative h-56 sm:h-72 lg:h-80 bg-zinc-100 dark:bg-[#0D0C18] border-b border-zinc-200/80 dark:border-white/[0.08]">
                {!heroImgFailed ? (
                  <>
                    <img
                      src="/src/assets/images/studio_desk_editorial_1796824858219.jpg"
                      alt="Minimalist writer desk"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#141322] via-[#141322]/30 to-transparent" />
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col justify-end p-6 sm:p-8 bg-gradient-to-br from-stone-100 to-stone-200 dark:from-[#1A1830] dark:to-[#0D0C18]">
                    <p className="font-display text-2xl font-semibold text-zinc-800 dark:text-white">
                      Kalaung Editorial Desk
                    </p>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-7">
                <h2 className="font-myanmar-serif text-lg sm:text-xl font-semibold text-zinc-950 dark:text-white leading-[1.65] [text-wrap:balance]">
                  မြန်မာ Content များ ဖန်တီးပါ
                </h2>
              </div>
            </div>
          ) : isGenerating ? (
            <GenerationLoadingCanvas
              mode="generate"
              estimatedSeconds={estimatedGenerationSec}
            />
          ) : draft ? (
            <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)]">
              {/* Result Top Action Bar */}
              <div className="px-5 sm:px-6 py-4 border-b border-zinc-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F8F7F5]/80 dark:bg-[#19182B]">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-zinc-950 dark:text-white truncate">
                    {draft.title}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
                    {platform} · {charCount} chars
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsEditingDraft(!isEditingDraft)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#0D0C18] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isEditingDraft ? (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>အချော</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ပြင်မည်</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#0D0C18] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                        <span>ကူးပြီး</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToLibrary}
                    disabled={isSaving}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] sm:min-h-[36px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {savedContentId ? (
                      <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isSaving ? '...' : savedContentId ? 'Update' : 'သိမ်းမည်'}
                    </span>
                  </button>
                </div>
              </div>

              {isRefining && (
                <GenerationLoadingCanvas
                  mode="refine"
                  compact
                  estimatedSeconds={estimatedRefineSec}
                />
              )}

              {/* Content Canvas (Preview vs Edit) */}
              <div className={isRefining ? 'opacity-55 pointer-events-none transition-opacity' : 'transition-opacity'}>
              {isEditingDraft ? (
                <div className="p-5 sm:p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Hook
                    </label>
                    <textarea
                      rows={2}
                      value={draft.hook}
                      onChange={(e) => setDraft({ ...draft, hook: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Body
                    </label>
                    <textarea
                      rows={10}
                      value={draft.body}
                      onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      CTA
                    </label>
                    <textarea
                      rows={2}
                      value={draft.cta}
                      onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Hashtags
                    </label>
                    <input
                      type="text"
                      value={draft.hashtags.join(' ')}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hashtags: e.target.value
                            .split(/\s+/)
                            .map((t) => t.trim())
                            .filter(Boolean)
                            .map((t) => (t.startsWith('#') ? t : `#${t}`)),
                        })
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs font-mono bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-5 sm:p-8 space-y-5 text-[15px] sm:text-[16px] text-zinc-900 dark:text-zinc-200 leading-[1.9] max-w-[68ch]">
                  {draft.hook && (
                    <p className="font-semibold text-base sm:text-[17px] text-zinc-950 dark:text-white whitespace-pre-line">
                      {draft.hook}
                    </p>
                  )}

                  <div className="whitespace-pre-line text-zinc-800 dark:text-zinc-200">
                    {draft.body}
                  </div>

                  {draft.cta && (
                    <p className="font-medium text-zinc-900 dark:text-zinc-100 pt-4 border-t border-zinc-100 dark:border-white/[0.08] whitespace-pre-line">
                      {draft.cta}
                    </p>
                  )}

                  {draft.hashtags.length > 0 && (
                    <p className="text-xs font-mono text-[#B83324] dark:text-[#FF7A73] pt-1 leading-relaxed break-words">
                      {draft.hashtags.join(' ')}
                    </p>
                  )}
                </div>
              )}
              </div>

              {/* Compact Outlined Refinement Chips (matching Screenshot 2) */}
              <div className="px-5 sm:px-6 py-4 bg-[#F8F7F5] dark:bg-[#19182B] border-t border-zinc-200/80 dark:border-white/[0.08] space-y-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'stronger_hook', label: 'Hook ပြောင်း', icon: Zap },
                    { id: 'shorter', label: 'ပိုတို', icon: Minimize2 },
                    { id: 'harder_sales', label: 'အရောင်းသွက်', icon: TrendingUp },
                    { id: 'softer_warm', label: 'နွေးထွေး', icon: Heart },
                  ].map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        disabled={isRefining}
                        onClick={() => handleRefine(action.id)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#0D0C18] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:border-[#E2342D] dark:hover:border-[#E2342D] hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
                        <span>{action.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={customRefineInput}
                    onChange={(e) => setCustomRefineInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customRefineInput.trim()) {
                        e.preventDefault();
                        void handleRefine('custom', customRefineInput);
                      }
                    }}
                    placeholder="စိတ်ကြိုက် ပြင်ခိုင်းရန်..."
                    className="flex-1 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-base sm:text-xs bg-white dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
                  />
                  <button
                    type="button"
                    disabled={isRefining || !customRefineInput.trim()}
                    onClick={() => void handleRefine('custom', customRefineInput)}
                    className="px-4 min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                  >
                    {isRefining ? 'ပြင်နေ...' : 'ပြင်ရေးမည်'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
