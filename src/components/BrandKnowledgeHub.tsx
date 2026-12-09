import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BookMarked, Check, Plus, Trash2, X } from 'lucide-react';
import { SAMPLE_BRAND_PROFILE } from '../constants/writerOptions';
import {
  FIELD_LIMITS,
  type BrandProfile,
  type BrandProfileInput,
  type BrandSource,
  type BrandSourceInput,
} from '../types/studio';
import { BrandSourcesPanel } from './BrandSourcesPanel';

interface BrandKnowledgeHubProps {
  brands: BrandProfile[];
  selectedBrandId: string;
  brandSources: BrandSource[];
  isSignedIn: boolean;
  isSaving: boolean;
  onSelectBrand: (brandId: string) => void;
  onSaveBrand: (
    input: BrandProfileInput,
    existingId?: string,
    pendingSources?: BrandSourceInput[]
  ) => Promise<BrandProfile | void>;
  onDeleteBrand: (brandId: string) => Promise<void>;
  onAddBrandSource: (profileId: string, input: BrandSourceInput) => Promise<BrandSource>;
  onUpdateBrandSource: (
    profileId: string,
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => Promise<void>;
  onDeleteBrandSource: (profileId: string, sourceId: string) => Promise<void>;
  onWriteWithBrand: (brandId: string) => void;
  onRequestSignIn: () => void;
}

const EMPTY_FORM: BrandProfileInput = {
  brandName: '',
  industry: '',
  brandStory: '',
  targetAudience: '',
  productsAndUsp: '',
  pricingAndOffers: '',
  contactAndCta: '',
  voiceGuidelines: '',
  defaultHashtags: [],
};

export function BrandKnowledgeHub({
  brands,
  selectedBrandId,
  brandSources,
  isSignedIn,
  isSaving,
  onSelectBrand,
  onSaveBrand,
  onDeleteBrand,
  onAddBrandSource,
  onUpdateBrandSource,
  onDeleteBrandSource,
  onWriteWithBrand,
  onRequestSignIn,
}: BrandKnowledgeHubProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<BrandProfileInput>(EMPTY_FORM);
  const [pendingSources, setPendingSources] = useState<BrandSource[]>([]);
  const [hashtagInput, setHashtagInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    if (!selectedBrandId) {
      setEditingId(undefined);
      return;
    }
    const found = brands.find((b) => b.id === selectedBrandId);
    if (found) {
      setEditingId(found.id);
      setForm({
        brandName: found.brandName,
        industry: found.industry,
        brandStory: found.brandStory,
        targetAudience: found.targetAudience,
        productsAndUsp: found.productsAndUsp,
        pricingAndOffers: found.pricingAndOffers,
        contactAndCta: found.contactAndCta,
        voiceGuidelines: found.voiceGuidelines,
        defaultHashtags: found.defaultHashtags || [],
      });
    }
  }, [selectedBrandId, brands]);

  const isSavedCloudBrand = Boolean(isSignedIn && editingId && !editingId.startsWith('local_'));
  const displayedSources = editingId ? brandSources : pendingSources;

  const handleCreateNew = () => {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setPendingSources([]);
    setFeedback(null);
    onSelectBrand('');
  };

  const handleLoadSample = () => {
    setEditingId(undefined);
    setForm(SAMPLE_BRAND_PROFILE);
    setPendingSources([]);
    setFeedback({
      type: 'success',
      text: 'နမူနာ Brand Data ဖြည့်ပေးပြီးပါပြီ။ လိုအပ်သလို ပြင်ဆင်ပြီး သိမ်းဆည်းနိုင်ပါသည်။',
    });
  };

  const handleApplySuggestedFields = (fields: Partial<BrandProfileInput>) => {
    setForm((prev) => {
      const mergedTags = Array.from(
        new Set([...(prev.defaultHashtags || []), ...(fields.defaultHashtags || [])])
      ).slice(0, FIELD_LIMITS.maxBrandHashtags);
      return {
        brandName: prev.brandName || (fields.brandName || '').slice(0, FIELD_LIMITS.brandName),
        industry: prev.industry || (fields.industry || '').slice(0, FIELD_LIMITS.industry),
        brandStory: prev.brandStory || (fields.brandStory || '').slice(0, FIELD_LIMITS.brandStory),
        targetAudience:
          prev.targetAudience || (fields.targetAudience || '').slice(0, FIELD_LIMITS.targetAudience),
        productsAndUsp:
          prev.productsAndUsp || (fields.productsAndUsp || '').slice(0, FIELD_LIMITS.productsAndUsp),
        pricingAndOffers:
          prev.pricingAndOffers ||
          (fields.pricingAndOffers || '').slice(0, FIELD_LIMITS.pricingAndOffers),
        contactAndCta:
          prev.contactAndCta || (fields.contactAndCta || '').slice(0, FIELD_LIMITS.contactAndCta),
        voiceGuidelines:
          prev.voiceGuidelines ||
          (fields.voiceGuidelines || '').slice(0, FIELD_LIMITS.voiceGuidelines),
        defaultHashtags: mergedTags,
      };
    });
    setFeedback({
      type: 'success',
      text: 'ဖိုင်/Link မှ ရရှိသော အချက်အလက်များကို ဗလာဖြစ်နေသော Brand အကွက်များထဲသို့ ဖြည့်သွင်းပေးပြီးပါပြီ။',
    });
  };

  const handleAddSourceFromPanel = async (
    input: BrandSourceInput,
    suggestedFields?: Partial<BrandProfileInput>
  ) => {
    if (editingId) {
      await onAddBrandSource(editingId, input);
      if (suggestedFields && !form.brandName.trim() && suggestedFields.brandName) {
        handleApplySuggestedFields(suggestedFields);
      }
    } else {
      const localSrc: BrandSource = {
        id: `local_src_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId: 'local',
        brandProfileId: 'pending',
        ...input,
      };
      setPendingSources((prev) => [localSrc, ...prev]);
      if (suggestedFields && !form.brandName.trim() && suggestedFields.brandName) {
        handleApplySuggestedFields(suggestedFields);
      }
    }
  };

  const handleUpdateSourceFromPanel = async (
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => {
    if (editingId) {
      await onUpdateBrandSource(editingId, sourceId, updates);
    } else {
      setPendingSources((prev) =>
        prev.map((s) => (s.id === sourceId ? { ...s, ...updates } : s))
      );
    }
  };

  const handleDeleteSourceFromPanel = async (sourceId: string) => {
    if (editingId) {
      await onDeleteBrandSource(editingId, sourceId);
    } else {
      setPendingSources((prev) => prev.filter((s) => s.id !== sourceId));
    }
  };

  const handleAddHashtag = () => {
    const cleaned = hashtagInput.trim().replace(/\s+/g, '');
    if (!cleaned) return;
    const normalized = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (form.defaultHashtags.length >= FIELD_LIMITS.maxBrandHashtags) {
      setFeedback({
        type: 'error',
        text: `Hashtag အများဆုံး ${FIELD_LIMITS.maxBrandHashtags} ခုအထိသာ ထည့်သွင်းနိုင်ပါသည်။`,
      });
      return;
    }
    if (!form.defaultHashtags.includes(normalized)) {
      setForm((prev) => ({
        ...prev,
        defaultHashtags: [...prev.defaultHashtags, normalized.slice(0, FIELD_LIMITS.hashtagMaxLength)],
      }));
    }
    setHashtagInput('');
  };

  const handleRemoveHashtag = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      defaultHashtags: prev.defaultHashtags.filter((t) => t !== tag),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.brandName.trim()) {
      setFeedback({ type: 'error', text: 'လုပ်ငန်း သို့မဟုတ် Page အမည်ကို ဖြည့်သွင်းပေးပါ။' });
      return;
    }

    try {
      const pendingInputs: BrandSourceInput[] = pendingSources.map((s) => ({
        sourceType: s.sourceType,
        title: s.title,
        sourceUrl: s.sourceUrl,
        fileName: s.fileName,
        mimeType: s.mimeType,
        fileSizeBytes: s.fileSizeBytes,
        summary: s.summary,
        extractedContent: s.extractedContent,
      }));

      const saved = await onSaveBrand(form, editingId, pendingInputs);
      if (saved) {
        setEditingId(saved.id);
        if (isSignedIn) {
          setPendingSources([]);
        }
      }
      setFeedback({
        type: 'success',
        text: isSignedIn
          ? 'Brand Data နှင့် တွဲဖက်ဖိုင်/Link များကို Firebase Database ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။'
          : 'ယခု Browser ထဲတွင် ယာယီသိမ်းဆည်းပြီးပါပြီ။ Firebase ထဲတွင် အမြဲတမ်းသိမ်းဆည်းရန် Google ဖြင့် ဝင်ရောက်ပါ။',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
      });
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;
    try {
      await onDeleteBrand(editingId);
      handleCreateNew();
      setFeedback({ type: 'success', text: 'Brand Profile ကို ဖျက်သိမ်းပြီးပါပြီ။' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ဖျက်သိမ်းမှု မအောင်မြင်ပါ။',
      });
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 sm:py-10">
      {/* Editorial Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-zinc-200 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#C83E2B] tracking-wide mb-2">
              Brand Knowledge Hub
            </p>
            <h1 className="font-myanmar-serif text-2xl sm:text-4xl font-semibold text-zinc-900 leading-tight [text-wrap:balance] mb-4">
              သင့်လုပ်ငန်းအချက်အလက်များကို တစ်ကြိမ်တည်း ကြိုတင်သိမ်းဆည်းထားပါ
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
              စာသားများအပြင် PDF, PNG/JPEG ပုံများ၊ Google Doc Link နှင့် Website Link များကိုပါ
              ကြိုတင်ထည့်သွင်းပြီး Firebase ထဲတွင် သိမ်းဆည်းထားနိုင်ပါသည်။ Content ရေးတိုင်း ထို Data
              အားလုံးကို တိကျစွာ ကိုးကားရေးသားပေးပါမည်။
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCreateNew}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Brand အသစ်ဖန်တီးမည်</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookMarked className="w-4 h-4" aria-hidden="true" />
              <span>နမူနာ Brand ဖြည့်ကြည့်မည်</span>
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={onRequestSignIn}
                className="text-sm font-medium text-[#C83E2B] hover:underline whitespace-nowrap shrink-0 px-2 py-2 cursor-pointer"
              >
                Firebase တွင် အမြဲသိမ်းရန် Google ဖြင့် ဝင်မည် →
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-56 lg:h-full min-h-[220px] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
            {!imageFailed ? (
              <img
                src="/src/assets/images/brand_craft_showcase_1796824857434.jpg"
                alt="Editorial paper swatches and lacquer seal representing brand knowledge craft"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col justify-end p-6 bg-gradient-to-br from-stone-100 to-stone-200">
                <p className="font-display text-lg font-semibold text-zinc-800">
                  Brand Voice Archive
                </p>
                <p className="text-xs text-zinc-600 mt-1">
                  Reusable business context for consistent Burmese copywriting
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-column Hub: Saved Profiles List + Structured Editor & Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Saved Profiles List */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              သိမ်းဆည်းထားသော Brand များ ({brands.length})
            </h2>
          </div>

          {brands.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <p className="text-sm font-medium text-zinc-900 mb-1.5">
                သိမ်းဆည်းထားသော Brand မရှိသေးပါ
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed mb-4">
                ညာဘက်တွင် သင့်လုပ်ငန်းအချက်အလက်များ သို့မဟုတ် PDF/ပုံ/Link များကို ထည့်သွင်းသိမ်းဆည်းပါ
                (သို့မဟုတ်) “နမူနာ Brand ဖြည့်ကြည့်မည်” ကို နှိပ်၍ စမ်းသပ်နိုင်ပါသည်။
              </p>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-200 overflow-hidden">
              {brands.map((brand) => {
                const isSelected = editingId === brand.id;
                return (
                  <div
                    key={brand.id}
                    className={`p-4 transition-colors ${
                      isSelected ? 'bg-[#C83E2B]/[0.04]' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBrand(brand.id);
                        setFeedback(null);
                      }}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-zinc-900 leading-snug">
                          {brand.brandName}
                        </p>
                        {isSelected && (
                          <span className="text-[11px] font-medium text-[#C83E2B] whitespace-nowrap shrink-0">
                            ရွေးချယ်ထားသည်
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-1 truncate">
                        {brand.industry || 'General Business'}
                        {brand.defaultHashtags?.length > 0
                          ? ` · ${brand.defaultHashtags.length} hashtags`
                          : ''}
                      </p>
                    </button>

                    <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onWriteWithBrand(brand.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#C83E2B] hover:underline cursor-pointer"
                      >
                        <span>ဤ Brand ဖြင့် Content ရေးမည်</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Column: Attached Files & Links + Brand Knowledge Form */}
        <section className="lg:col-span-8 space-y-6">
          <BrandSourcesPanel
            sources={displayedSources}
            isSignedIn={isSignedIn}
            hasSavedBrandId={isSavedCloudBrand}
            onAddSource={handleAddSourceFromPanel}
            onUpdateSource={handleUpdateSourceFromPanel}
            onDeleteSource={handleDeleteSourceFromPanel}
            onApplySuggestedFields={handleApplySuggestedFields}
          />

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-200">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900">
                  {editingId ? 'Brand Data ပြင်ဆင်ရန်' : 'Brand Data အသစ် ဖြည့်သွင်းရန်'}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  ဤအချက်အလက်များနှင့် အထက်ပါ ဖိုင်/Link များကို AI Content Writer က တိကျစွာ
                  ကိုးကားရေးသားပေးပါမည်။
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={() => onWriteWithBrand(editingId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#C83E2B] border border-[#C83E2B]/30 rounded-lg hover:bg-[#C83E2B]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Content Studio သို့သွားမည်</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {feedback && (
              <div
                role="status"
                className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="brandName" className="text-xs font-semibold text-zinc-800">
                    Brand / Page အမည် *
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                    {form.brandName.length}/{FIELD_LIMITS.brandName}
                  </span>
                </div>
                <input
                  id="brandName"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.brandName}
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  placeholder="ဥပမာ - Shwe Yi Artisan Tea"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="industry" className="text-xs font-semibold text-zinc-800">
                    လုပ်ငန်းအမျိုးအစား (Industry)
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                    {form.industry.length}/{FIELD_LIMITS.industry}
                  </span>
                </div>
                <input
                  id="industry"
                  type="text"
                  maxLength={FIELD_LIMITS.industry}
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  placeholder="ဥပမာ - Skincare, Cafe, Education, Fashion"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="brandStory" className="text-xs font-semibold text-zinc-800">
                  လုပ်ငန်းအကြောင်းနှင့် ရည်ရွယ်ချက် (Brand Story &amp; Values)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {form.brandStory.length}/{FIELD_LIMITS.brandStory}
                </span>
              </div>
              <textarea
                id="brandStory"
                rows={3}
                maxLength={FIELD_LIMITS.brandStory}
                value={form.brandStory}
                onChange={(e) => setForm({ ...form, brandStory: e.target.value })}
                placeholder="သင့်လုပ်ငန်း ဘာကြောင့် စတင်ဖြစ်ခဲ့သလဲ၊ Customer တွေကို ဘယ်လိုတန်ဖိုးပေးချင်သလဲ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="targetAudience" className="text-xs font-semibold text-zinc-800">
                  အဓိက ပစ်မှတ်ထားသူများ (Target Audience)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {form.targetAudience.length}/{FIELD_LIMITS.targetAudience}
                </span>
              </div>
              <textarea
                id="targetAudience"
                rows={2}
                maxLength={FIELD_LIMITS.targetAudience}
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                placeholder="ဥပမာ - အသက် ၂၀-၃၅ ကြား ရုံးဝန်ထမ်းများ၊ အိမ်ရှင်မများ၊ B2B လုပ်ငန်းရှင်များ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="productsAndUsp" className="text-xs font-semibold text-zinc-800">
                  ကုန်ပစ္စည်း / ဝန်ဆောင်မှုများနှင့် အဓိက အားသာချက်များ (Products &amp; USP)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {form.productsAndUsp.length}/{FIELD_LIMITS.productsAndUsp}
                </span>
              </div>
              <textarea
                id="productsAndUsp"
                rows={4}
                maxLength={FIELD_LIMITS.productsAndUsp}
                value={form.productsAndUsp}
                onChange={(e) => setForm({ ...form, productsAndUsp: e.target.value })}
                placeholder="အဓိကရောင်းချသော ပစ္စည်းစာရင်း၊ ပါဝင်ပစ္စည်းများ၊ တခြားဆိုင်တွေထက် ဘာပိုကောင်းသလဲ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="pricingAndOffers" className="text-xs font-semibold text-zinc-800">
                    ဈေးနှုန်းနှင့် ပရိုမိုးရှင်းများ (Pricing &amp; Offers)
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                    {form.pricingAndOffers.length}/{FIELD_LIMITS.pricingAndOffers}
                  </span>
                </div>
                <textarea
                  id="pricingAndOffers"
                  rows={3}
                  maxLength={FIELD_LIMITS.pricingAndOffers}
                  value={form.pricingAndOffers}
                  onChange={(e) => setForm({ ...form, pricingAndOffers: e.target.value })}
                  placeholder="ဈေးနှုန်းအပိုင်းအခြား၊ Discount၊ Delivery Free အစီအစဉ်များ..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="contactAndCta" className="text-xs font-semibold text-zinc-800">
                    ဆက်သွယ်ရန်နှင့် CTA အချက်အလက်
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                    {form.contactAndCta.length}/{FIELD_LIMITS.contactAndCta}
                  </span>
                </div>
                <textarea
                  id="contactAndCta"
                  rows={3}
                  maxLength={FIELD_LIMITS.contactAndCta}
                  value={form.contactAndCta}
                  onChange={(e) => setForm({ ...form, contactAndCta: e.target.value })}
                  placeholder="ဖုန်းနံပါတ်၊ ဆိုင်လိပ်စာ၊ Messenger/Viber/Telegram Link..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="voiceGuidelines" className="text-xs font-semibold text-zinc-800">
                  စာရေးဟန် ညွှန်ကြားချက် (Brand Voice Do&apos;s &amp; Don&apos;ts)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {form.voiceGuidelines.length}/{FIELD_LIMITS.voiceGuidelines}
                </span>
              </div>
              <textarea
                id="voiceGuidelines"
                rows={2}
                maxLength={FIELD_LIMITS.voiceGuidelines}
                value={form.voiceGuidelines}
                onChange={(e) => setForm({ ...form, voiceGuidelines: e.target.value })}
                placeholder="ဥပမာ - 'ရှင့်/မောင်လေး' စသည်ဖြင့် ခေါ်ဝေါ်ပါ၊ ဈေးပေါသည်ဟု မရေးဘဲ 'တန်ဖိုးသင့်သည်' ဟုရေးပါ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] leading-relaxed"
              />
            </div>

            {/* Default Brand Hashtags */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="brandHashtagInput" className="text-xs font-semibold text-zinc-800">
                  Brand အတွက် ပုံမှန်ထည့်သုံးလေ့ရှိသော #Hashtags ({form.defaultHashtags.length}/
                  {FIELD_LIMITS.maxBrandHashtags})
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  id="brandHashtagInput"
                  type="text"
                  value={hashtagInput}
                  onChange={(e) => setHashtagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddHashtag();
                    }
                  }}
                  placeholder="#YourBrandName ဟုရိုက်ပြီး Enter နှိပ်ပါ"
                  className="flex-1 px-3.5 py-2 text-sm bg-[#FAF9F6] border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
                />
                <button
                  type="button"
                  onClick={handleAddHashtag}
                  className="px-4 py-2 text-xs font-medium text-zinc-800 bg-zinc-100 border border-zinc-300 rounded-lg hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ထည့်မည်
                </button>
              </div>

              {form.defaultHashtags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {form.defaultHashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleRemoveHashtag(tag)}
                      title="ဖယ်ရှားရန် နှိပ်ပါ"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-zinc-700 bg-zinc-100 border border-zinc-200 rounded-md hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                    >
                      <span>{tag}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-5 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Brand ကို ဖျက်မည်</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#C83E2B] rounded-lg hover:bg-[#B23322] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSaving
                    ? 'သိမ်းဆည်းနေသည်...'
                    : editingId
                    ? 'ပြင်ဆင်မှုများ သိမ်းဆည်းမည်'
                    : 'Brand Data သိမ်းဆည်းမည်'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
