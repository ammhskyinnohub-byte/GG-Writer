import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Edit3,
  LogIn,
  MessageSquare,
  PenTool,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { FIELD_LIMITS, type WritingStyleProfile, type WritingStyleProfileInput, type WritingStyleSource, type WritingStyleSourceInput } from '../types/studio';
import { BrandSourcesPanel } from './BrandSourcesPanel';

interface WritingStyleHubProps {
  styleProfiles: WritingStyleProfile[];
  selectedStyleId: string;
  styleSources: WritingStyleSource[];
  isSignedIn: boolean;
  isSaving: boolean;
  onSelectStyle: (styleId: string) => void;
  onSaveStyle: (
    input: WritingStyleProfileInput,
    existingId?: string,
    pendingSources?: WritingStyleSourceInput[]
  ) => Promise<WritingStyleProfile | void>;
  onDeleteStyle: (styleId: string) => Promise<void>;
  onAddStyleSource: (profileId: string, input: WritingStyleSourceInput) => Promise<WritingStyleSource>;
  onUpdateStyleSource: (
    profileId: string,
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => Promise<void>;
  onDeleteStyleSource: (profileId: string, sourceId: string) => Promise<void>;
  onWriteWithStyle: (styleId: string) => void;
  onRequestSignIn: () => void;
}

const EMPTY_FORM: WritingStyleProfileInput = {
  profileName: '',
  authorBio: '',
  toneAndCadence: '',
  sampleTexts: '',
};

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]';

export function WritingStyleHub({
  styleProfiles,
  selectedStyleId,
  styleSources,
  isSignedIn,
  isSaving,
  onSelectStyle,
  onSaveStyle,
  onDeleteStyle,
  onAddStyleSource,
  onUpdateStyleSource,
  onDeleteStyleSource,
  onWriteWithStyle,
  onRequestSignIn,
}: WritingStyleHubProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<WritingStyleProfileInput>(EMPTY_FORM);
  const [pendingSources, setPendingSources] = useState<WritingStyleSource[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedStyleId) {
      setEditingId(undefined);
      return;
    }
    const found = styleProfiles.find((p) => p.id === selectedStyleId);
    if (found) {
      setEditingId(found.id);
      setForm({
        profileName: found.profileName,
        authorBio: found.authorBio,
        toneAndCadence: found.toneAndCadence,
        sampleTexts: found.sampleTexts,
      });
    }
  }, [selectedStyleId, styleProfiles]);

  const isSavedCloudProfile = Boolean(isSignedIn && editingId && !editingId.startsWith('local_'));
  const displayedSources = editingId ? styleSources : pendingSources;

  const handleCreateNew = () => {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setPendingSources([]);
    setFeedback(null);
    onSelectStyle('');
  };

  const handleLoadSample = () => {
    setEditingId(undefined);
    setForm({
      profileName: 'My Professional Columnist Style',
      authorBio: 'Experienced Myanmar creative writer and essayist focusing on insightful storytelling.',
      toneAndCadence: 'Warm, thoughtful, rhythmic, engaging sentence pacing, empathetic toward readers.',
      sampleTexts: 'လူတိုင်းမှာ ကိုယ်ပိုင်ပြောချင်တဲ့ပုံပြင်တစ်ပုဒ်စီရှိကြတယ်။ အဲ့ဒီပုံပြင်တွေကို စာကြောင်းတစ်ကြောင်းချင်းစီမှာ အသက်သွင်းရေးသားတတ်ဖို့ လိုပါတယ်...',
    });
    setPendingSources([]);
    setFeedback({ type: 'success', text: 'နမူနာ Writing Style ပုံစံ ဖြည့်ပြီးပါပြီ။' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.profileName.trim()) {
      setFeedback({ type: 'error', text: 'Writing Style Profile အမည်ကို ထည့်သွင်းပေးပါ။' });
      return;
    }

    setFeedback(null);
    try {
      const sourceInputs: WritingStyleSourceInput[] = displayedSources.map((s) => ({
        sourceType: s.sourceType,
        title: s.title,
        sourceUrl: s.sourceUrl,
        fileName: s.fileName,
        mimeType: s.mimeType,
        fileSizeBytes: s.fileSizeBytes,
        summary: s.summary,
        extractedContent: s.extractedContent,
      }));

      const saved = await onSaveStyle(form, editingId, sourceInputs);
      if (saved) {
        setEditingId(saved.id);
        onSelectStyle(saved.id);
      }
      setFeedback({ type: 'success', text: 'Writing Style ကို အောင်မြင်စွာ သိမ်းဆည်းပြီးပါပြီ။' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
      });
    }
  };

  const handleAddSourceFromPanel = async (input: WritingStyleSourceInput) => {
    if (editingId && !editingId.startsWith('local_')) {
      await onAddStyleSource(editingId, input);
    } else {
      const localSrc: WritingStyleSource = {
        id: `local_wsrc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId: 'local',
        styleProfileId: editingId || 'local_draft',
        ...input,
      };
      setPendingSources((prev) => [localSrc, ...prev]);
    }
  };

  const handleUpdateSourceFromPanel = async (
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => {
    if (editingId && !editingId.startsWith('local_') && !sourceId.startsWith('local_wsrc_')) {
      await onUpdateStyleSource(editingId, sourceId, updates);
    } else {
      setPendingSources((prev) =>
        prev.map((s) => (s.id === sourceId ? { ...s, ...updates } : s))
      );
    }
  };

  const handleDeleteSourceFromPanel = async (sourceId: string) => {
    if (editingId && !editingId.startsWith('local_') && !sourceId.startsWith('local_wsrc_')) {
      await onDeleteStyleSource(editingId, sourceId);
    } else {
      setPendingSources((prev) => prev.filter((s) => s.id !== sourceId));
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-5 sm:py-8 space-y-6">
      {/* Top Banner */}
      <section className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#E2342D]/10 dark:bg-[#E2342D]/20 border border-[#E2342D]/30 rounded-full text-xs font-semibold text-[#E2342D]">
            <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Writer Voice &amp; Style Trainer</span>
          </div>
          <h1 className="font-myanmar-serif text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-white leading-[1.65]">
            သင့်ကိုယ်ပိုင် ရေးဟန် (Writing Style) ကို လေ့ကျင့်ပါ
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
            သင်ရေးဖူးသော ဆောင်းပါးများ၊ Post များကို ဖိုင်များ (PDF, Google Doc, Website) အဖြစ် တင်သွင်းခြင်း သို့မဟုတ် နမူနာစာသားများ ဖြည့်သွင်းခြင်းဖြင့် AI သည် သင့်စတိုင်၊ စကားလုံးရွေးချယ်ပုံနှင့် ရေးဟန်ကို အတိအကျ အတုယူ ရေးသားပေးမည် ဖြစ်ပါသည်။
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl shadow-[0_6px_16px_rgba(226,52,45,0.35)] hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Style အသစ်</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#141322] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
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
      </section>

      {/* Main 2-Column Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Saved Profiles */}
        <aside className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
            Saved Writing Styles ({styleProfiles.length})
          </h2>

          {styleProfiles.length === 0 ? (
            <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">သိမ်းထားသော Writing Style မရှိသေးပါ</p>
            </div>
          ) : (
            <div className="flex lg:flex-col gap-3 lg:gap-0 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 snap-x no-scrollbar lg:bg-white dark:lg:bg-[#141322] lg:border lg:border-zinc-200/90 dark:lg:border-white/[0.09] lg:rounded-2xl lg:divide-y lg:divide-zinc-200/80 dark:lg:divide-white/[0.07] lg:shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              {styleProfiles.map((prof) => {
                const isSelected = editingId === prof.id;
                return (
                  <div
                    key={prof.id}
                    className={`min-w-[230px] sm:min-w-[260px] lg:min-w-0 snap-start rounded-2xl lg:rounded-none border lg:border-0 p-3.5 transition-colors ${
                      isSelected
                        ? 'bg-white dark:bg-[#1E1C32] lg:bg-[#E2342D]/[0.06] dark:lg:bg-[#E2342D]/[0.14] border-[#E2342D] dark:border-[#E2342D]'
                        : 'bg-white dark:bg-[#141322] border-zinc-200/90 dark:border-white/[0.09] hover:bg-zinc-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStyle(prof.id);
                        setFeedback(null);
                      }}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-zinc-950 dark:text-white leading-relaxed truncate">
                          {prof.profileName}
                        </p>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#E2342D] shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed truncate">
                        {prof.authorBio || 'Style Profile'}
                      </p>
                    </button>

                    <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onDeleteStyle(prof.id)}
                        className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ဖျက်ရန်</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onWriteWithStyle(prof.id)}
                        className="inline-flex items-center gap-1 min-h-[30px] text-xs font-medium text-[#E2342D] hover:underline cursor-pointer"
                      >
                        <span>ဤစတိုင်ဖြင့် ရေးမည်</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Sources uploader + Form */}
        <section className="lg:col-span-8 space-y-6">
          <BrandSourcesPanel
            mode="style"
            sources={displayedSources}
            isSignedIn={isSignedIn}
            hasSavedBrandId={isSavedCloudProfile}
            onAddSource={handleAddSourceFromPanel}
            onUpdateSource={handleUpdateSourceFromPanel}
            onDeleteSource={handleDeleteSourceFromPanel}
            onApplySuggestedFields={() => {}}
          />

          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                {editingId ? 'Writing Style ပြင်ဆင်ရန်' : 'Writing Style အသစ်သတ်မှတ်ရန်'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => onWriteWithStyle(editingId)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-[#E2342D] border border-[#E2342D]/35 rounded-xl hover:bg-[#E2342D]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Studio တွင်သုံးမည်</span>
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

            <div>
              <label
                htmlFor="profileName"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <PenTool className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
                <span>Style Profile Name *</span>
              </label>
              <input
                id="profileName"
                type="text"
                maxLength={120}
                value={form.profileName}
                onChange={(e) => setForm({ ...form, profileName: e.target.value })}
                placeholder="ဥပမာ - My Casual Storytelling Style"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="authorBio"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Author Bio</span>
                </label>
                <textarea
                  id="authorBio"
                  rows={2}
                  maxLength={1000}
                  value={form.authorBio}
                  onChange={(e) => setForm({ ...form, authorBio: e.target.value })}
                  placeholder="စာရေးသူ၏ နောက်ခံ (သို့) ရည်ရွယ်ချက်..."
                  className={`${INPUT_CLASS} leading-relaxed`}
                />
              </div>

              <div>
                <label
                  htmlFor="toneAndCadence"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Tone &amp; Rhythm Guidance</span>
                </label>
                <textarea
                  id="toneAndCadence"
                  rows={2}
                  maxLength={1500}
                  value={form.toneAndCadence}
                  onChange={(e) => setForm({ ...form, toneAndCadence: e.target.value })}
                  placeholder="စကားလုံးရွေးချယ်ပုံ၊ အသံထွက်ဟန် (Tone), စာကြောင်း အတိုအရှည်..."
                  className={`${INPUT_CLASS} leading-relaxed`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="sampleTexts"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Sample Writing Texts (Past Content Text)</span>
              </label>
              <textarea
                id="sampleTexts"
                rows={4}
                maxLength={FIELD_LIMITS.brandStory}
                value={form.sampleTexts}
                onChange={(e) => setForm({ ...form, sampleTexts: e.target.value })}
                placeholder="သင်ရေးဖူးသော နမူနာစာပိုဒ်များကို ဤနေရာတွင် တိုက်ရိုက်ကူးထည့်နိုင်သည်..."
                className={`${INPUT_CLASS} leading-relaxed font-myanmar`}
              />
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 min-h-[44px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 shadow-[0_6px_16px_rgba(226,52,45,0.35)]"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{isSaving ? 'သိမ်းဆည်းနေ...' : 'Writing Style သိမ်းဆည်းမည်'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
