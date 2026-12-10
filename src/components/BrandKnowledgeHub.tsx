import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Briefcase,
  Check,
  Hash,
  LogIn,
  MessageSquare,
  Package,
  Percent,
  Phone,
  Plus,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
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

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]';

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
      text: 'နမူနာ Brand ဖြည့်ပြီးပါပြီ။',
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
      text: 'Brand Data ဖြည့်သွင်းပြီးပါပြီ။',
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
        text: `Hashtag အများဆုံး ${FIELD_LIMITS.maxBrandHashtags} ခုသာ ထည့်နိုင်ပါသည်။`,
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
      setFeedback({ type: 'error', text: 'Brand အမည် ထည့်ပေးပါ။' });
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
          ? 'Firebase ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။'
          : 'ယာယီသိမ်းပြီး — အမြဲသိမ်းရန် Google ဖြင့် ဝင်ပါ။',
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
      setFeedback({ type: 'success', text: 'ဖျက်သိမ်းပြီးပါပြီ။' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ဖျက်သိမ်းမှု မအောင်မြင်ပါ။',
      });
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
      {/* Compact Editorial Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-zinc-200/90 dark:border-white/[0.08] items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#E2342D] leading-relaxed">Brand Knowledge Hub</p>
            <h1 className="font-myanmar-serif text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white leading-[1.65] [text-wrap:balance]">
              Brand Data များ ကြိုတင်သိမ်းဆည်းရန်
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCreateNew}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl shadow-[0_6px_16px_rgba(226,52,45,0.35)] hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Brand အသစ်</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#141322] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookMarked className="w-4 h-4" aria-hidden="true" />
              <span>နမူနာဖြည့်</span>
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={onRequestSignIn}
                className="inline-flex items-center gap-1.5 px-3 min-h-[42px] text-xs font-medium text-[#E2342D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Google ဖြင့်သိမ်း</span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="relative h-32 sm:h-40 lg:h-full min-h-[128px] rounded-2xl overflow-hidden border border-zinc-200/90 dark:border-white/[0.1] bg-zinc-100 dark:bg-[#141322]">
            {!imageFailed ? (
              <>
                <img
                  src="/src/assets/images/brand_craft_showcase_1796824857434.jpg"
                  alt="Brand archive"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
                <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#0B0A14]/70 via-transparent to-transparent" />
              </>
            ) : (
              <div className="w-full h-full flex flex-col justify-end p-4 bg-gradient-to-br from-stone-100 to-stone-200 dark:from-[#1A1830] dark:to-[#0D0C18]">
                <p className="font-display text-base font-semibold text-zinc-800 dark:text-white">
                  Brand Voice Archive
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-column Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-6">
        {/* Saved Profiles List */}
        <aside className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
            Saved Brands ({brands.length})
          </h2>

          {brands.length === 0 ? (
            <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">သိမ်းထားသော Brand မရှိသေးပါ</p>
            </div>
          ) : (
            <div className="flex lg:flex-col gap-3 lg:gap-0 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 snap-x no-scrollbar lg:bg-white dark:lg:bg-[#141322] lg:border lg:border-zinc-200/90 dark:lg:border-white/[0.09] lg:rounded-2xl lg:divide-y lg:divide-zinc-200/80 dark:lg:divide-white/[0.07] lg:shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              {brands.map((brand) => {
                const isSelected = editingId === brand.id;
                return (
                  <div
                    key={brand.id}
                    className={`min-w-[230px] sm:min-w-[260px] lg:min-w-0 snap-start rounded-2xl lg:rounded-none border lg:border-0 p-3.5 transition-colors ${
                      isSelected
                        ? 'bg-white dark:bg-[#1E1C32] lg:bg-[#E2342D]/[0.06] dark:lg:bg-[#E2342D]/[0.14] border-[#E2342D] dark:border-[#E2342D]'
                        : 'bg-white dark:bg-[#141322] border-zinc-200/90 dark:border-white/[0.09] hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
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
                        <p className="text-sm font-semibold text-zinc-950 dark:text-white leading-relaxed truncate">
                          {brand.brandName}
                        </p>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#E2342D] shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed truncate">
                        {brand.industry || 'General'}
                      </p>
                    </button>

                    <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => onWriteWithBrand(brand.id)}
                        className="inline-flex items-center gap-1 min-h-[30px] text-xs font-medium text-[#E2342D] hover:underline cursor-pointer"
                      >
                        <span>Content ရေးမည်</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Column: Files/Links + Concise Brand Form */}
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
            className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                {editingId ? 'Brand Data ပြင်ဆင်ရန်' : 'Brand Data ဖြည့်သွင်းရန်'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => onWriteWithBrand(editingId)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-[#E2342D] border border-[#E2342D]/35 rounded-xl hover:bg-[#E2342D]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {feedback && (
              <div
                role="status"
                className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="brandName"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Brand အမည် *</span>
                </label>
                <input
                  id="brandName"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.brandName}
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  placeholder="ဥပမာ - Shwe Yi Tea"
                  className={`${INPUT_CLASS} min-h-[44px] py-2`}
                />
              </div>

              <div>
                <label
                  htmlFor="industry"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Industry</span>
                </label>
                <input
                  id="industry"
                  type="text"
                  maxLength={FIELD_LIMITS.industry}
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  placeholder="Skincare, Cafe, Fashion..."
                  className={`${INPUT_CLASS} min-h-[44px] py-2`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="brandStory"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Brand Story</span>
              </label>
              <textarea
                id="brandStory"
                rows={2}
                maxLength={FIELD_LIMITS.brandStory}
                value={form.brandStory}
                onChange={(e) => setForm({ ...form, brandStory: e.target.value })}
                placeholder="လုပ်ငန်းနောက်ခံနှင့် ရည်ရွယ်ချက်..."
                className={`${INPUT_CLASS} leading-relaxed`}
              />
            </div>

            <div>
              <label
                htmlFor="targetAudience"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <Users className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Target Customers</span>
              </label>
              <textarea
                id="targetAudience"
                rows={2}
                maxLength={FIELD_LIMITS.targetAudience}
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                placeholder="ရုံးဝန်ထမ်းများ၊ အိမ်ရှင်မများ၊ B2B..."
                className={`${INPUT_CLASS} leading-relaxed`}
              />
            </div>

            <div>
              <label
                htmlFor="productsAndUsp"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <Package className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Products &amp; USP</span>
              </label>
              <textarea
                id="productsAndUsp"
                rows={3}
                maxLength={FIELD_LIMITS.productsAndUsp}
                value={form.productsAndUsp}
                onChange={(e) => setForm({ ...form, productsAndUsp: e.target.value })}
                placeholder="ကုန်ပစ္စည်းများနှင့် အဓိက အားသာချက်..."
                className={`${INPUT_CLASS} leading-relaxed`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pricingAndOffers"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <Percent className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Pricing &amp; Promo</span>
                </label>
                <textarea
                  id="pricingAndOffers"
                  rows={2}
                  maxLength={FIELD_LIMITS.pricingAndOffers}
                  value={form.pricingAndOffers}
                  onChange={(e) => setForm({ ...form, pricingAndOffers: e.target.value })}
                  placeholder="ဈေးနှုန်း၊ Discount, Delivery..."
                  className={`${INPUT_CLASS} leading-relaxed`}
                />
              </div>

              <div>
                <label
                  htmlFor="contactAndCta"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Contact &amp; CTA</span>
                </label>
                <textarea
                  id="contactAndCta"
                  rows={2}
                  maxLength={FIELD_LIMITS.contactAndCta}
                  value={form.contactAndCta}
                  onChange={(e) => setForm({ ...form, contactAndCta: e.target.value })}
                  placeholder="ဖုန်းနံပါတ်၊ လိပ်စာ၊ Messenger..."
                  className={`${INPUT_CLASS} leading-relaxed`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="voiceGuidelines"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Voice Guidelines</span>
              </label>
              <textarea
                id="voiceGuidelines"
                rows={2}
                maxLength={FIELD_LIMITS.voiceGuidelines}
                value={form.voiceGuidelines}
                onChange={(e) => setForm({ ...form, voiceGuidelines: e.target.value })}
                placeholder="Brand ၏ စကားပြောဟန် / သုံးနှုန်းလိုသော စကားလုံး / ရှောင်ရန်..."
                className={`${INPUT_CLASS} leading-relaxed`}
              />
            </div>

            {/* Default Brand Hashtags */}
            <div>
              <label
                htmlFor="brandHashtagInput"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <Hash className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Default #Hashtags</span>
              </label>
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
                  placeholder="#YourBrand"
                  className={`flex-1 min-h-[44px] sm:min-h-[40px] ${INPUT_CLASS}`}
                />
                <button
                  type="button"
                  aria-label="Add hashtag"
                  onClick={handleAddHashtag}
                  className="inline-flex items-center justify-center w-11 min-h-[44px] sm:min-h-[40px] text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-[#1E1C30] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-200 dark:hover:bg-white/[0.1] transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {form.defaultHashtags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {form.defaultHashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleRemoveHashtag(tag)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-[#1E1C30] border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-300 transition-colors cursor-pointer"
                    >
                      <span>{tag}</span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-200/80 dark:border-white/[0.08] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSaving}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] sm:min-h-[40px] text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>ဖျက်မည်</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[46px] sm:min-h-[42px] text-sm font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl shadow-[0_8px_20px_-6px_rgba(226,52,45,0.45)] hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSaving ? 'သိမ်းနေ...' : editingId ? 'Update သိမ်းမည်' : 'သိမ်းဆည်းမည်'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
