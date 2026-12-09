import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  BookmarkCheck,
  Building2,
  Check,
  Copy,
  Database,
  Edit3,
  Eye,
  Feather,
  Film,
  FileText,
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
  Shuffle,
  Sliders,
  SlidersHorizontal,
  Smile,
  TrendingUp,
  Zap,
  X,
  Briefcase,
  Crown,
  BookOpen,
  Sun,
} from 'lucide-react';
import {
  CURATED_HASHTAG_PRESETS,
  LENGTH_OPTIONS,
  PLATFORM_OPTIONS,
  TONE_OPTIONS,
  WRITING_STYLE_OPTIONS,
} from '../constants/writerOptions';
import { postApiJson } from '../lib/api';
import type {
  BrandProfile,
  BrandSource,
  ContentLength,
  DraftContentResult,
  GeneratedContent,
  TopicIdea,
} from '../types/studio';

interface ContentStudioProps {
  brands: BrandProfile[];
  selectedBrandId: string;
  brandSources: BrandSource[];
  onSelectBrand: (id: string) => void;
  onGoToBrands: () => void;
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
  }) => Promise<string | void>;
  loadedContent: GeneratedContent | null;
  onClearLoadedContent: () => void;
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
  onSelectBrand,
  onGoToBrands,
  onSaveContent,
  loadedContent,
  onClearLoadedContent,
  isSignedIn,
  onRequestSignIn,
}: ContentStudioProps) {
  const activeBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) || null,
    [brands, selectedBrandId]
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
    setIsEditingDraft(false);
    setMobilePanel('result');
    setStatusMessage({
      type: 'success',
      text: 'Library မှ Content ကို ဖွင့်ပြီးပါပြီ။',
    });
    onClearLoadedContent();
  }, [loadedContent, onClearLoadedContent, onSelectBrand]);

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

  const scrollToWorkspaceTopOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      workspaceTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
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
        platform,
        writingStyle,
        tone,
        topic: topic.trim(),
        extraBrief: extraBrief.trim(),
        length,
        hashtags,
        autoGenerateHashtags,
        includeContactCta,
      });

      setDraft({
        title: data.title || topic.trim(),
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
  };

  const handleRefine = async (refineAction: string, customInstruction = '') => {
    if (!draft) return;
    setIsRefining(true);
    setStatusMessage(null);

    try {
      const data = await postApiJson<DraftContentResult>('/api/content/refine', {
        brandProfile: activeBrand,
        brandSources,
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
        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-200/70 rounded-xl border border-zinc-200">
          <button
            type="button"
            onClick={() => setMobilePanel('setup')}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mobilePanel === 'setup'
                ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-600'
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
                ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-600'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ရလဒ်{draft ? ' (1)' : ''}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN: Compact Icon-Driven Writer Controls */}
        <section
          className={`${
            mobilePanel === 'setup' ? 'block' : 'hidden lg:block'
          } lg:col-span-5 bg-white border border-zinc-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5`}
        >
          {/* 1. Brand Data */}
          <div className="pb-4 border-b border-zinc-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="brandSelect"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900"
              >
                <Building2 className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                <span>Brand Data</span>
              </label>
              <button
                type="button"
                onClick={onGoToBrands}
                className="text-xs font-medium text-[#B83324] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {brands.length > 0 ? 'စီမံမည်' : '+ Brand ထည့်'}
              </button>
            </div>

            <select
              id="brandSelect"
              value={selectedBrandId}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
            >
              <option value="">— Brand မရွေးဘဲ ရေးမည် —</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.brandName} {brand.industry ? `(${brand.industry})` : ''}
                </option>
              ))}
            </select>

            {activeBrand && brandSources.length > 0 && (
              <p className="text-[11px] text-zinc-500 truncate">
                Sources ({brandSources.length}): {brandSources.map((s) => s.title).join(' · ')}
              </p>
            )}
          </div>

          {/* 2. Topic */}
          <div className="space-y-2.5 pb-4 border-b border-zinc-200/80">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="topicInput"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                <span>Topic *</span>
              </label>
              <button
                type="button"
                onClick={handleSuggestTopics}
                disabled={isSuggestingTopics}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#B83324] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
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
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900 leading-relaxed"
            />

            {topicIdeas.length > 0 && (
              <div className="divide-y divide-zinc-200/80 border border-zinc-200 rounded-xl bg-[#F8F7F5] overflow-hidden">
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
                    className="w-full text-left p-2.5 min-h-[44px] hover:bg-zinc-100 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-zinc-900 leading-snug">{idea.topic}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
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
              className="w-full min-h-[40px] px-3.5 py-2 text-base sm:text-xs bg-[#F8F7F5] border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
            />
          </div>

          {/* 3. Platform */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
              <Share2 className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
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
                        ? 'bg-[#141416] text-white border-[#141416]'
                        : 'bg-[#F8F7F5] text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Writing Style (Compact Icon + Label Tiles) */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
              <Feather className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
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
                        ? 'bg-[#B83324]/[0.06] border-[#B83324] text-zinc-950 font-semibold'
                        : 'bg-[#F8F7F5] border-zinc-200 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#B83324]' : 'text-zinc-500'}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Tone (Compact Icon + Label Tiles) */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
              <Sliders className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
              <span>Tone</span>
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
                        ? 'bg-[#141416] text-white border-[#141416]'
                        : 'bg-[#F8F7F5] text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-medium truncate">{opt.myanmarLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Length */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
              <AlignLeft className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
              <span>Length</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-xl border border-zinc-200/90">
              {LENGTH_OPTIONS.map((opt) => {
                const active = length === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLength(opt.id)}
                    className={`min-h-[44px] py-1.5 px-2 text-center rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold whitespace-nowrap">{opt.myanmarLabel}</span>
                    <span className="block text-[10px] font-mono tabular-nums text-zinc-500">
                      {opt.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Hashtags (#) */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-200/80">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="studioHashtagInput"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900"
              >
                <Hash className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                <span>Hashtags</span>
              </label>
              {activeBrand && activeBrand.defaultHashtags?.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    activeBrand.defaultHashtags.forEach((t) => addHashtag(t));
                  }}
                  className="text-[11px] font-medium text-[#B83324] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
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
                className="flex-1 min-h-[42px] sm:min-h-[38px] px-3.5 py-2 text-base sm:text-xs bg-[#F8F7F5] border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
              />
              <button
                type="button"
                aria-label="Add hashtag"
                onClick={() => {
                  addHashtag(hashtagInput);
                  setHashtagInput('');
                }}
                className="inline-flex items-center justify-center w-11 min-h-[42px] sm:min-h-[38px] text-xs font-medium text-zinc-800 bg-zinc-100 border border-zinc-300 rounded-xl hover:bg-zinc-200 transition-colors shrink-0 cursor-pointer"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-zinc-800 bg-zinc-100 border border-zinc-200 rounded-lg hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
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
                    className="px-2 py-1 text-[11px] font-mono text-zinc-600 bg-white border border-zinc-200 rounded-lg hover:border-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <label className="flex items-center gap-2 min-h-[34px] text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateHashtags}
                  onChange={(e) => setAutoGenerateHashtags(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-[#B83324] focus:ring-[#B83324]"
                />
                <span>AI # ထပ်ဖြည့်</span>
              </label>
              <label className="flex items-center gap-2 min-h-[34px] text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContactCta}
                  onChange={(e) => setIncludeContactCta(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-[#B83324] focus:ring-[#B83324]"
                />
                <span>Brand CTA ထည့်</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#B83324] rounded-xl hover:bg-[#9E2A1D] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          >
            <PenTool className="w-4 h-4" aria-hidden="true" />
            <span>{isGenerating ? 'ရေးသားနေသည်...' : 'Content ရေးပေးပါ'}</span>
          </button>
        </section>

        {/* RIGHT COLUMN: Creative Output Canvas */}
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
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Setup</span>
            </button>
            {draft && (
              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {charCount} chars
              </span>
            )}
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {!draft && !isGenerating ? (
            <div className="bg-white border border-zinc-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="h-56 sm:h-72 lg:h-80 bg-zinc-100 border-b border-zinc-200/80">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/studio_desk_editorial_1796824858219.jpg"
                    alt="Minimalist writer desk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-end p-6 sm:p-8 bg-gradient-to-br from-stone-100 to-stone-200">
                    <p className="font-display text-2xl font-semibold text-zinc-800">
                      Kalaung Editorial Desk
                    </p>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                <h2 className="font-myanmar-serif text-lg sm:text-2xl font-semibold text-zinc-950 leading-snug [text-wrap:balance]">
                  Brand Data နှင့် စတိုင်အတိုင်း မြန်မာ Content များ ဖန်တီးပါ
                </h2>

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-zinc-200/80 text-xs text-zinc-700">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#B83324] shrink-0" aria-hidden="true" />
                    <span className="font-medium truncate">Brand Data</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Feather className="w-4 h-4 text-[#B83324] shrink-0" aria-hidden="true" />
                    <span className="font-medium truncate">သဘာဝမြန်မာစာ</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#B83324] shrink-0" aria-hidden="true" />
                    <span className="font-medium truncate">Refine &amp; Save</span>
                  </div>
                </div>
              </div>
            </div>
          ) : isGenerating ? (
            <div className="bg-white border border-zinc-200/90 rounded-2xl p-6 sm:p-8 space-y-5 animate-pulse shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="h-5 bg-zinc-200 rounded w-1/3" />
              <div className="space-y-3">
                <div className="h-4 bg-zinc-200 rounded w-full" />
                <div className="h-4 bg-zinc-200 rounded w-11/12" />
                <div className="h-4 bg-zinc-100 rounded w-4/5" />
              </div>
              <div className="space-y-3 pt-4 border-t border-zinc-100">
                <div className="h-4 bg-zinc-200 rounded w-full" />
                <div className="h-4 bg-zinc-200 rounded w-10/12" />
              </div>
            </div>
          ) : draft ? (
            <div className="bg-white border border-zinc-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              {/* Result Top Action Bar */}
              <div className="px-5 sm:px-6 py-4 border-b border-zinc-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F8F7F5]/80">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-zinc-950 truncate">
                    {draft.title}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5 tabular-nums truncate">
                    {activeBrand ? activeBrand.brandName : 'General'} · {platform} · {charCount} chars
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsEditingDraft(!isEditingDraft)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[36px] text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-xl hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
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
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[36px] text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-xl hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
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
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] sm:min-h-[36px] text-xs font-medium text-white bg-[#141416] rounded-xl hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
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

              {draft.writerNote && (
                <div className="px-5 sm:px-6 py-2.5 bg-[#F8F7F5] border-b border-zinc-200/80 text-xs text-zinc-600 leading-relaxed">
                  {draft.writerNote}
                </div>
              )}

              {/* Content Canvas (Preview vs Edit) */}
              {isEditingDraft ? (
                <div className="p-5 sm:p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Hook
                    </label>
                    <textarea
                      rows={2}
                      value={draft.hook}
                      onChange={(e) => setDraft({ ...draft, hook: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Body
                    </label>
                    <textarea
                      rows={10}
                      value={draft.body}
                      onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      CTA
                    </label>
                    <textarea
                      rows={2}
                      value={draft.cta}
                      onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] border border-zinc-300 rounded-xl leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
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
                      className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs font-mono bg-[#F8F7F5] border border-zinc-300 rounded-xl"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-5 sm:p-8 space-y-5 text-[15px] sm:text-[16px] text-zinc-900 leading-[1.9] max-w-[68ch]">
                  {draft.hook && (
                    <p className="font-semibold text-base sm:text-[17px] text-zinc-950 whitespace-pre-line">
                      {draft.hook}
                    </p>
                  )}

                  <div className="whitespace-pre-line text-zinc-800">{draft.body}</div>

                  {draft.cta && (
                    <p className="font-medium text-zinc-900 pt-4 border-t border-zinc-100 whitespace-pre-line">
                      {draft.cta}
                    </p>
                  )}

                  {draft.hashtags.length > 0 && (
                    <p className="text-xs font-mono text-[#B83324] pt-1 leading-relaxed break-words">
                      {draft.hashtags.join(' ')}
                    </p>
                  )}
                </div>
              )}

              {/* Compact Icon-Based Refinement Bar */}
              <div className="px-5 sm:px-6 py-4 bg-[#F8F7F5] border-t border-zinc-200/80 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'stronger_hook', label: 'Hook မိုက်အောင်', icon: Zap },
                    { id: 'more_creative', label: 'Angle ပြောင်း', icon: Shuffle },
                    { id: 'shorter', label: 'ပိုတိုအောင်', icon: Minimize2 },
                    { id: 'harder_sales', label: 'အရောင်းသွက်', icon: TrendingUp },
                    { id: 'softer_warm', label: 'ပိုနွေးထွေး', icon: Heart },
                  ].map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        disabled={isRefining}
                        onClick={() => handleRefine(action.id)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-xl hover:border-zinc-500 hover:text-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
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
                        handleRefine('custom', customRefineInput);
                      }
                    }}
                    placeholder="စိတ်ကြိုက် ပြင်ခိုင်းရန်..."
                    className="flex-1 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-base sm:text-xs bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/15 focus:border-zinc-900"
                  />
                  <button
                    type="button"
                    disabled={isRefining || !customRefineInput.trim()}
                    onClick={() => handleRefine('custom', customRefineInput)}
                    className="px-4 min-h-[44px] sm:min-h-[38px] text-xs font-medium text-white bg-[#141416] rounded-xl hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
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
