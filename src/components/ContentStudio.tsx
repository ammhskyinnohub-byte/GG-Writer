import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Copy,
  Edit3,
  Eye,
  Lightbulb,
  PenTool,
  Plus,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import {
  CURATED_HASHTAG_PRESETS,
  LENGTH_OPTIONS,
  PLATFORM_OPTIONS,
  TONE_OPTIONS,
  WRITING_STYLE_OPTIONS,
} from '../constants/writerOptions';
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
  const [copiedDesignKey, setCopiedDesignKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Sync brand default hashtags when user switches Brand Profile
  useEffect(() => {
    if (activeBrand?.defaultHashtags?.length && !loadedContent) {
      setHashtags(activeBrand.defaultHashtags);
    }
  }, [activeBrand?.id, loadedContent]);

  // Populate studio when user loads a piece from Library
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
    setStatusMessage({
      type: 'success',
      text: 'သိမ်းဆည်းထားသော Content ကို စတူဒီယိုထဲသို့ ဖွင့်ပေးပြီးပါပြီ။',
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

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Content ရေးသားမည့် အကြောင်းအရာ (Topic) ကို ဦးစွာ ထည့်သွင်းပေးပါ။',
      });
      return;
    }

    setStatusMessage(null);
    setIsGenerating(true);
    setSavedContentId(undefined);
    setIsEditingDraft(false);

    try {
      const response = await fetch('/api/content/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Content ရေးသားရာတွင် အမှားအယွင်း ဖြစ်ပေါ်နေပါသည်။');
      }

      setDraft({
        title: data.title || topic.trim(),
        designHeadline: data.designHeadline || '',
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
      const response = await fetch('/api/content/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandProfile: activeBrand,
          brandSources,
          currentDraft: draft,
          refineAction,
          customInstruction,
          writingStyle,
          tone,
          length,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'ပြန်လည်ပြင်ဆင်မှု မအောင်မြင်ပါ။');
      }

      setDraft({
        title: data.title || draft.title,
        designHeadline: data.designHeadline || draft.designHeadline || '',
        hook: data.hook || '',
        body: data.body || '',
        cta: data.cta || '',
        hashtags: Array.isArray(data.hashtags) ? data.hashtags : draft.hashtags,
        writerNote: data.writerNote || '',
      });
      setCustomRefineInput('');
      setStatusMessage({
        type: 'success',
        text: 'Content ကို စတိုင်အသစ်ဖြင့် ပြန်လည်မွမ်းမံပေးပြီးပါပြီ။',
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
      const response = await fetch('/api/brand/suggest-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandProfile: activeBrand, brandSources }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Topic Idea ရှာဖွေမှု မအောင်မြင်ပါ။');
      }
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

  const handleCopyDesignHeadline = async (text: string, key: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopiedDesignKey(key);
      setTimeout(() => {
        setCopiedDesignKey((prev) => (prev === key ? null : prev));
      }, 1800);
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
        text: savedContentId
          ? 'ပြင်ဆင်ထားသော Content ကို Library ထဲတွင် Update လုပ်ပြီးပါပြီ။'
          : 'Content ကို သင့် Library ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။',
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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Saved Brand Data Selector + Writer Controls */}
        <section className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-6">
          {/* 1. Saved Brand Profile Selector */}
          <div className="pb-5 border-b border-zinc-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="brandSelect" className="text-xs font-semibold text-zinc-900">
                ၁။ သိမ်းထားသော Brand Data ရွေးချယ်ရန်
              </label>
              <button
                type="button"
                onClick={onGoToBrands}
                className="text-xs font-medium text-[#C83E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {brands.length > 0 ? 'Brand Data စီမံရန်' : '+ Brand Data အသစ်ထည့်ရန်'}
              </button>
            </div>

            <select
              id="brandSelect"
              value={selectedBrandId}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
            >
              <option value="">— Brand Data မသုံးဘဲ ယေဘုယျရေးမည် —</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.brandName} {brand.industry ? `(${brand.industry})` : ''}
                </option>
              ))}
            </select>

            {activeBrand ? (
              <div className="text-xs text-zinc-600 leading-relaxed pt-1 space-y-1">
                <div>
                  <span className="font-medium text-zinc-800">Active Data: </span>
                  <span>
                    {[
                      activeBrand.brandStory && 'Brand Story',
                      activeBrand.targetAudience && 'Target Audience',
                      activeBrand.productsAndUsp && 'Product USP',
                      activeBrand.pricingAndOffers && 'Pricing/Offers',
                      activeBrand.contactAndCta && 'Contact CTA',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Brand Name Only'}
                  </span>
                </div>
                {brandSources.length > 0 && (
                  <div className="text-zinc-500">
                    <span className="font-medium text-zinc-700">
                      Attached Sources ({brandSources.length}):{' '}
                    </span>
                    <span>{brandSources.map((s) => s.title).join(' · ')}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 leading-relaxed">
                သင့်လုပ်ငန်း Data များ (စာသား၊ PDF၊ ပုံ၊ Google Doc၊ Website Link) ကို “Brand Data
                များ” တွင် ကြိုတင်သိမ်းထားပါက Content ရေးတိုင်း အလိုအလျောက် ထည့်သွင်းရေးသားပေးပါမည်။
              </p>
            )}
          </div>

          {/* 2. Topic / Subject */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="topicInput" className="text-xs font-semibold text-zinc-900">
                ၂။ ရေးသားမည့် အကြောင်းအရာ (Topic) *
              </label>
              <button
                type="button"
                onClick={handleSuggestTopics}
                disabled={isSuggestingTopics}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C83E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSuggestingTopics ? 'ရှာဖွေနေသည်...' : 'Topic Idea အကြံပြုပါ'}</span>
              </button>
            </div>
            <textarea
              id="topicInput"
              rows={3}
              maxLength={500}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="ဥပမာ - စနေ၊ တနင်္ဂနွေ မနက်ခင်း Promotion အကြောင်း (သို့) ဝန်ဆောင်မှုအသစ် မိတ်ဆက်ခြင်း..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
            />

            {topicIdeas.length > 0 && (
              <div className="pt-1 space-y-2">
                <p className="text-[11px] font-medium text-zinc-500">
                  အကြံပြုထားသော Topic နှင့် ပုံ Design စာသားတို (နှိပ်၍ ရွေးချယ်နိုင်သည်)
                </p>
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-lg bg-[#FAF9F6] overflow-hidden">
                  {topicIdeas.map((idea, idx) => {
                    const copyKey = `topic-${idx}`;
                    const isHeadlineCopied = copiedDesignKey === copyKey;
                    return (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 p-2.5 hover:bg-zinc-100/80 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setTopic(idea.topic);
                            if (idea.visualHeadline) {
                              setExtraBrief(`ပုံ Design ခေါင်းစဉ်: ${idea.visualHeadline}`);
                            }
                            const matchedStyle = WRITING_STYLE_OPTIONS.find(
                              (s) =>
                                s.id.toLowerCase() === idea.recommendedStyle.toLowerCase() ||
                                idea.recommendedStyle.toLowerCase().includes(s.id.toLowerCase())
                            );
                            if (matchedStyle) setWritingStyle(matchedStyle.id);
                          }}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-zinc-900 leading-snug">
                            {idea.topic}
                          </p>
                          {idea.visualHeadline && (
                            <p className="text-[11px] text-zinc-700 mt-1 leading-snug">
                              <span className="text-zinc-500">ပုံ Design စာသားတို: </span>
                              <span className="font-semibold text-[#C83E2B]">
                                “{idea.visualHeadline}”
                              </span>
                            </p>
                          )}
                          <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                            {idea.angle} · {idea.recommendedStyle}
                          </p>
                        </button>

                        {idea.visualHeadline && (
                          <button
                            type="button"
                            onClick={() => handleCopyDesignHeadline(idea.visualHeadline, copyKey)}
                            title="ပုံ Design စာသားတိုကို Copy ကူးမည်"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-600 bg-white border border-zinc-200 rounded hover:border-zinc-400 hover:text-zinc-900 transition-colors shrink-0 cursor-pointer"
                          >
                            {isHeadlineCopied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                                <span>ကူးပြီး</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <input
              type="text"
              value={extraBrief}
              onChange={(e) => setExtraBrief(e.target.value)}
              placeholder="ထပ်ဖြည့်ချင်သော အချက်အလက်ရှိပါက ရေးပါ (Optional)"
              className="w-full px-3.5 py-2 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
            />
          </div>

          {/* 3. Platform */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-900">
              ၃။ Platform / Content ပုံစံ
            </label>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((opt) => {
                const active = platform === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlatform(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-[#FAF9F6] text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    {opt.myanmarLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Writing Style */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-900">
              ၄။ Writing Style (ရေးသားဟန်)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {WRITING_STYLE_OPTIONS.map((opt) => {
                const active = writingStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWritingStyle(opt.id)}
                    className={`p-2.5 text-left rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C83E2B]/[0.06] border-[#C83E2B] text-zinc-900'
                        : 'bg-[#FAF9F6] border-zinc-200 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-semibold leading-snug">{opt.myanmarLabel}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Tone */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-900">
              ၅။ Tone (လေသံ)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TONE_OPTIONS.map((opt) => {
                const active = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-[#FAF9F6] text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-medium truncate">{opt.myanmarLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Length */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-900">
              ၆။ စာအရှည် (Length)
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-lg border border-zinc-200">
              {LENGTH_OPTIONS.map((opt) => {
                const active = length === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLength(opt.id)}
                    className={`py-2 px-2 text-center rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold whitespace-nowrap">{opt.myanmarLabel}</span>
                    <span className="block text-[10px] font-mono tabular-nums text-zinc-500 mt-0.5">
                      {opt.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Hashtags (#) */}
          <div className="space-y-2.5 pt-2 border-t border-zinc-200">
            <div className="flex items-center justify-between">
              <label htmlFor="studioHashtagInput" className="text-xs font-semibold text-zinc-900">
                ၇။ Hashtag များ (#)
              </label>
              {activeBrand && activeBrand.defaultHashtags?.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    activeBrand.defaultHashtags.forEach((t) => addHashtag(t));
                  }}
                  className="text-[11px] font-medium text-[#C83E2B] hover:underline cursor-pointer"
                >
                  + Brand # များထည့်မည်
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
                placeholder="#tag ရိုက်ပြီး Enter နှိပ်ပါ"
                className="flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
              />
              <button
                type="button"
                onClick={() => {
                  addHashtag(hashtagInput);
                  setHashtagInput('');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 border border-zinc-300 rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ထည့်</span>
              </button>
            </div>

            {hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hashtags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => removeHashtag(tag)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono text-zinc-800 bg-zinc-100 border border-zinc-200 rounded-md hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <span>{tag}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {CURATED_HASHTAG_PRESETS.filter((t) => !hashtags.includes(t))
                .slice(0, 6)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => addHashtag(preset)}
                    className="px-2 py-1 text-[11px] font-mono text-zinc-600 bg-white border border-zinc-200 rounded hover:border-zinc-400 hover:text-zinc-900 transition-colors cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
            </div>

            <div className="pt-2 space-y-2">
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateHashtags}
                  onChange={(e) => setAutoGenerateHashtags(e.target.checked)}
                  className="rounded border-zinc-300 text-[#C83E2B] focus:ring-[#C83E2B]"
                />
                <span>သင့်တော်သော #Hashtag အသစ်များ AI မှ ထပ်ဖြည့်ပေးမည်</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContactCta}
                  onChange={(e) => setIncludeContactCta(e.target.checked)}
                  className="rounded border-zinc-300 text-[#C83E2B] focus:ring-[#C83E2B]"
                />
                <span>Brand ၏ ဆက်သွယ်ရန် / CTA အချက်အလက် ထည့်ရေးမည်</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#C83E2B] rounded-lg hover:bg-[#B23322] transition-colors cursor-pointer disabled:opacity-60"
          >
            <PenTool className="w-4 h-4" aria-hidden="true" />
            <span>{isGenerating ? 'မြန်မာ Content ရေးသားနေသည်...' : 'Creative Content ရေးပေးပါ'}</span>
          </button>
        </section>

        {/* RIGHT COLUMN: Creative Output Canvas & Refinement */}
        <section className="lg:col-span-7 space-y-6">
          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {!draft && !isGenerating ? (
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="h-64 sm:h-80 bg-zinc-100 border-b border-zinc-200">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/studio_desk_editorial_1796824858219.jpg"
                    alt="Warm minimalist writer desk with notebook, brass fountain pen, and celadon teacup"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-end p-8 bg-gradient-to-br from-stone-100 to-stone-200">
                    <p className="font-display text-2xl font-semibold text-zinc-800">
                      Kalaung Editorial Desk
                    </p>
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div>
                  <p className="text-xs font-medium text-[#C83E2B] mb-1.5">
                    Myanmar Copywriting Workspace
                  </p>
                  <h2 className="font-myanmar-serif text-xl sm:text-2xl font-semibold text-zinc-900 [text-wrap:balance]">
                    သင့် Brand Data နှင့် စတိုင်အတိုင်း ရသမြောက် မြန်မာ Content များ ဖန်တီးပါ
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-zinc-200 text-xs text-zinc-600 leading-relaxed">
                  <div>
                    <p className="font-semibold text-zinc-900 mb-1">01. Brand Data အမြဲအသင့်</p>
                    <p>
                      တစ်ကြိမ်သိမ်းထားရုံဖြင့် Product USP, ဈေးနှုန်းနှင့် CTA များကို
                      အလိုအလျောက် ယူသုံးပေးသည်။
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-zinc-900 mb-1">02. သဘာဝကျသော မြန်မာစကားပြေ</p>
                    <p>
                      ဘာသာပြန်သံမဟုတ်ဘဲ စာဖတ်သူစိတ်ထဲ ထိမိစေမည့် မြန်မာ Content Writer
                      လက်ရာအတိုင်း ရေးပေးသည်။
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-zinc-900 mb-1">03. တစ်ချက်နှိပ် ပြင်ဆင်နိုင်</p>
                    <p>
                      Hook ပိုမိုက်အောင်ပြင်ခြင်း၊ ပိုတိုအောင်ချုံ့ခြင်းနှင့် Library တွင်
                      သိမ်းဆည်းခြင်းများ ပြုလုပ်နိုင်သည်။
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : isGenerating ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-8 space-y-6 animate-pulse">
              <div className="h-5 bg-zinc-200 rounded w-1/3" />
              <div className="space-y-3">
                <div className="h-4 bg-zinc-200 rounded w-full" />
                <div className="h-4 bg-zinc-200 rounded w-11/12" />
                <div className="h-4 bg-zinc-100 rounded w-4/5" />
              </div>
              <div className="space-y-3 pt-4 border-t border-zinc-100">
                <div className="h-4 bg-zinc-200 rounded w-full" />
                <div className="h-4 bg-zinc-200 rounded w-10/12" />
                <div className="h-4 bg-zinc-100 rounded w-3/4" />
              </div>
              <p className="text-xs text-zinc-500 pt-2">
                သင့် Brand Data နှင့် ရွေးချယ်ထားသော Style အတိုင်း မြန်မာ Content ရေးသားနေပါသည်...
              </p>
            </div>
          ) : draft ? (
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              {/* Result Top Action Bar */}
              <div className="px-6 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6]/60">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-zinc-900 truncate">
                    {draft.title}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                    {activeBrand ? activeBrand.brandName : 'General'} · {platform} · {writingStyle} ·{' '}
                    {charCount} chars
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsEditingDraft(!isEditingDraft)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    {isEditingDraft ? (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>အချောကြည့်မည်</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ပြင်ဆင်မည်</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        <span>ကူးပြီး</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy All</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToLibrary}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savedContentId ? (
                      <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isSaving
                        ? 'သိမ်းနေသည်...'
                        : savedContentId
                        ? 'Update သိမ်းမည်'
                        : 'သိမ်းဆည်းမည်'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Poster / Graphic Design Headline & Writer Editorial Note */}
              {draft.designHeadline && (
                <div className="px-6 py-3 bg-white border-b border-zinc-200 flex items-center justify-between gap-3">
                  <div className="min-w-0 text-xs leading-relaxed">
                    <span className="text-zinc-500 font-medium">ပုံ Design ထဲထည့်မည့် စာသားတို: </span>
                    <span className="font-semibold text-[#C83E2B]">{draft.designHeadline}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyDesignHeadline(draft.designHeadline || '', 'draft-design')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-zinc-700 bg-[#FAF9F6] border border-zinc-200 rounded-md hover:border-zinc-400 transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedDesignKey === 'draft-design' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        <span>ကူးပြီး</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {draft.writerNote && (
                <div className="px-6 py-3 bg-[#FAF9F6] border-b border-zinc-200 text-xs text-zinc-600 leading-relaxed">
                  <span className="font-semibold text-zinc-800">Writer Note: </span>
                  {draft.writerNote}
                </div>
              )}

              {/* Content Canvas (Preview vs Edit) */}
              {isEditingDraft ? (
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      ခေါင်းစဉ် (Title)
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      ပုံ Design ထဲထည့်မည့် ခေါင်းစဉ်စာသားတို (Design Headline)
                    </label>
                    <input
                      type="text"
                      value={draft.designHeadline || ''}
                      onChange={(e) => setDraft({ ...draft, designHeadline: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      အစပျိုးစာသား (Hook)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.hook}
                      onChange={(e) => setDraft({ ...draft, hook: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      အဓိကစာကိုယ် (Body)
                    </label>
                    <textarea
                      rows={10}
                      value={draft.body}
                      onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Call-To-Action (CTA)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.cta}
                      onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Hashtags (Space ခြား၍ ရေးပါ)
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
                      className="w-full px-3.5 py-2 text-xs font-mono bg-[#FAF9F6] border border-zinc-300 rounded-lg"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-6 sm:p-8 space-y-5 text-[15px] text-zinc-900 leading-[1.85]">
                  {draft.hook && (
                    <p className="font-semibold text-base sm:text-[17px] text-zinc-950 whitespace-pre-line">
                      {draft.hook}
                    </p>
                  )}

                  <div className="whitespace-pre-line text-zinc-800">{draft.body}</div>

                  {draft.cta && (
                    <p className="font-medium text-zinc-900 pt-3 border-t border-zinc-100 whitespace-pre-line">
                      {draft.cta}
                    </p>
                  )}

                  {draft.hashtags.length > 0 && (
                    <p className="text-xs font-mono text-[#C83E2B] pt-1 leading-relaxed">
                      {draft.hashtags.join(' ')}
                    </p>
                  )}
                </div>
              )}

              {/* One-Click AI Refinement Bar */}
              <div className="px-6 py-5 bg-[#FAF9F6] border-t border-zinc-200 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-zinc-800">
                    စာသားကို ထပ်မံပြုပြင်မွမ်းမံရန် (Refine)
                  </p>
                  {isRefining && (
                    <span className="text-xs text-[#C83E2B] font-medium">ပြင်ဆင်ရေးသားနေသည်...</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'stronger_hook', label: 'Hook ပိုမိုက်အောင်ပြင်' },
                    { id: 'more_creative', label: 'Creative Angle ပြောင်းရေး' },
                    { id: 'shorter', label: 'ပိုတိုအောင်ချုံ့မည်' },
                    { id: 'harder_sales', label: 'အရောင်းပိုသွက်အောင်ပြင်' },
                    { id: 'softer_warm', label: 'ပိုနွေးထွေးအောင်ပြင်' },
                  ].map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      disabled={isRefining}
                      onClick={() => handleRefine(action.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:border-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      <span>{action.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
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
                    placeholder="ဥပမာ - လူငယ်ဆန်ဆန် ဗန်းစကားလေးနည်းနည်းထည့်ပြီး ပြန်ရေးပေးပါ..."
                    className="flex-1 px-3.5 py-2 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
                  />
                  <button
                    type="button"
                    disabled={isRefining || !customRefineInput.trim()}
                    onClick={() => handleRefine('custom', customRefineInput)}
                    className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                  >
                    ပြင်ရေးမည်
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
