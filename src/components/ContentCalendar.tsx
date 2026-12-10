import { useMemo, useState, type FormEvent } from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Feather,
  FileText,
  Film,
  Instagram,
  Lightbulb,
  Link2,
  Megaphone,
  PenTool,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PLATFORM_OPTIONS, WRITING_STYLE_OPTIONS } from '../constants/writerOptions';
import { postApiJson } from '../lib/api';
import {
  FIELD_LIMITS,
  formatBrandOptionLabel,
  type BrandProfile,
  type BrandSource,
  type CalendarEntry,
  type CalendarEntryInput,
  type CalendarPlanItem,
  type CalendarStatus,
  type GeneratedContent,
} from '../types/studio';

interface ContentCalendarProps {
  entries: CalendarEntry[];
  brands: BrandProfile[];
  selectedBrandId: string;
  brandSources: BrandSource[];
  contents: GeneratedContent[];
  isSignedIn: boolean;
  onSelectBrand: (brandId: string) => void;
  onCreateEntry: (input: CalendarEntryInput) => Promise<CalendarEntry | void>;
  onUpdateEntry: (entryId: string, input: CalendarEntryInput) => Promise<void>;
  onUpdateStatus: (entryId: string, status: CalendarStatus) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onWriteInStudio: (entry: CalendarEntry) => void;
  onLoadSavedContent: (content: GeneratedContent) => void;
  onRequestSignIn: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_META: Record<
  CalendarStatus,
  {
    label: string;
    icon: typeof Lightbulb;
    chipClass: string;
    dotClass: string;
  }
> = {
  idea: {
    label: 'စိတ်ကူး',
    icon: Lightbulb,
    chipClass:
      'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    dotClass: 'bg-amber-500',
  },
  draft: {
    label: 'မူကြမ်း',
    icon: Clock,
    chipClass:
      'bg-zinc-100 dark:bg-white/[0.08] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-white/[0.14]',
    dotClass: 'bg-zinc-400',
  },
  ready: {
    label: 'အဆင်သင့်',
    icon: CheckCircle2,
    chipClass:
      'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-500',
  },
  published: {
    label: 'တင်ပြီး',
    icon: Send,
    chipClass:
      'bg-[#E2342D]/10 dark:bg-[#E2342D]/20 text-[#B83324] dark:text-[#FF857D] border-[#E2342D]/30',
    dotClass: 'bg-[#E2342D]',
  },
};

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

function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNextStatus(status: CalendarStatus): CalendarStatus {
  switch (status) {
    case 'idea':
      return 'draft';
    case 'draft':
      return 'ready';
    case 'ready':
      return 'published';
    case 'published':
      return 'idea';
  }
}

export function ContentCalendar({
  entries,
  brands,
  selectedBrandId,
  brandSources,
  contents,
  isSignedIn,
  onSelectBrand,
  onCreateEntry,
  onUpdateEntry,
  onUpdateStatus,
  onDeleteEntry,
  onWriteInStudio,
  onLoadSavedContent,
  onRequestSignIn,
}: ContentCalendarProps) {
  const todayStr = useMemo(() => formatYMD(new Date()), []);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [filterBrandId, setFilterBrandId] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<CalendarStatus | 'ALL'>('ALL');

  const [showPlanner, setShowPlanner] = useState(false);
  const [plannerBrandId, setPlannerBrandId] = useState<string>(selectedBrandId);
  const [plannerStartDate, setPlannerStartDate] = useState<string>(todayStr);
  const [plannerDays, setPlannerDays] = useState<number>(7);
  const [plannerGoal, setPlannerGoal] = useState<string>('');
  const [isPlanning, setIsPlanning] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formState, setFormState] = useState<CalendarEntryInput>({
    brandProfileId: selectedBrandId || '',
    brandNameSnapshot: '',
    scheduledDate: todayStr,
    title: '',
    topic: '',
    platform: PLATFORM_OPTIONS[0].id,
    writingStyle: WRITING_STYLE_OPTIONS[0].id,
    status: 'idea',
    notes: '',
    linkedContentId: '',
  });

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (filterBrandId !== 'ALL' && entry.brandProfileId !== filterBrandId) return false;
      if (filterStatus !== 'ALL' && entry.status !== filterStatus) return false;
      return true;
    });
  }, [entries, filterBrandId, filterStatus]);

  const entriesByDate = useMemo(() => {
    const map: Record<string, CalendarEntry[]> = {};
    for (const entry of filteredEntries) {
      if (!map[entry.scheduledDate]) map[entry.scheduledDate] = [];
      map[entry.scheduledDate].push(entry);
    }
    return map;
  }, [filteredEntries]);

  const monthCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      cells.push({ dateStr: formatYMD(d), dayNum: d.getDate(), inMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ dateStr: formatYMD(d), dayNum: day, inMonth: true });
    }

    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const needed = 7 - remainder;
      for (let i = 1; i <= needed; i++) {
        const d = new Date(year, month + 1, i);
        cells.push({ dateStr: formatYMD(d), dayNum: i, inMonth: false });
      }
    }

    return cells;
  }, [year, month]);

  const selectedDateEntries = useMemo(
    () => entriesByDate[selectedDate] || [],
    [entriesByDate, selectedDate]
  );

  const monthAgendaEntries = useMemo(() => {
    return filteredEntries.filter((e) => e.scheduledDate.startsWith(monthPrefix));
  }, [filteredEntries, monthPrefix]);

  const openCreateModal = (dateStr: string) => {
    const chosenBrand = brands.find((b) => b.id === (selectedBrandId || filterBrandId));
    setEditingEntryId(null);
    setFormState({
      brandProfileId: chosenBrand?.id || '',
      brandNameSnapshot: chosenBrand?.brandName || '',
      scheduledDate: dateStr,
      title: '',
      topic: '',
      platform: PLATFORM_OPTIONS[0].id,
      writingStyle: WRITING_STYLE_OPTIONS[0].id,
      status: 'idea',
      notes: '',
      linkedContentId: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (entry: CalendarEntry) => {
    setEditingEntryId(entry.id);
    setFormState({
      brandProfileId: entry.brandProfileId || '',
      brandNameSnapshot: entry.brandNameSnapshot || '',
      scheduledDate: entry.scheduledDate,
      title: entry.title,
      topic: entry.topic,
      platform: entry.platform || PLATFORM_OPTIONS[0].id,
      writingStyle: entry.writingStyle || WRITING_STYLE_OPTIONS[0].id,
      status: entry.status || 'idea',
      notes: entry.notes || '',
      linkedContentId: entry.linkedContentId || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim()) {
      setFeedback({ type: 'error', text: 'ခေါင်းစဉ် ထည့်ပေးပါ။' });
      return;
    }

    const brand = brands.find((b) => b.id === formState.brandProfileId);
    const payload: CalendarEntryInput = {
      ...formState,
      brandNameSnapshot: brand?.brandName || formState.brandNameSnapshot || 'General',
      title: formState.title.trim().slice(0, FIELD_LIMITS.title),
      topic: formState.topic.trim().slice(0, FIELD_LIMITS.topic),
      notes: formState.notes.trim().slice(0, FIELD_LIMITS.calendarNotes),
    };

    setIsSaving(true);
    setFeedback(null);
    try {
      if (editingEntryId) {
        await onUpdateEntry(editingEntryId, payload);
        setFeedback({ type: 'success', text: 'Calendar ပြင်ဆင်ပြီးပါပြီ။' });
      } else {
        await onCreateEntry(payload);
        setFeedback({ type: 'success', text: 'Calendar ထဲသို့ ထည့်သွင်းပြီးပါပြီ။' });
      }
      setSelectedDate(payload.scheduledDate);
      setIsModalOpen(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'သိမ်းဆည်းမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteFromModal = async () => {
    if (!editingEntryId) return;
    setIsSaving(true);
    try {
      await onDeleteEntry(editingEntryId);
      setIsModalOpen(false);
      setFeedback({ type: 'success', text: 'ဖျက်သိမ်းပြီးပါပြီ။' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ဖျက်သိမ်းမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGeneratePlan = async () => {
    const activePlannerBrand =
      brands.find((b) => b.id === (plannerBrandId || selectedBrandId)) || null;
    if (activePlannerBrand && activePlannerBrand.id !== selectedBrandId) {
      onSelectBrand(activePlannerBrand.id);
    }

    setIsPlanning(true);
    setFeedback(null);
    try {
      const data = await postApiJson<{ items?: CalendarPlanItem[] }>('/api/calendar/plan', {
        brandProfile: activePlannerBrand,
        brandSources: activePlannerBrand?.id === selectedBrandId ? brandSources : [],
        startDate: plannerStartDate,
        days: plannerDays,
        campaignGoal: plannerGoal.trim(),
      });

      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        throw new Error('Calendar Plan ထုတ်ပေးနိုင်ခြင်း မရှိပါ။');
      }

      for (const item of items) {
        await onCreateEntry({
          brandProfileId: activePlannerBrand?.id || '',
          brandNameSnapshot: activePlannerBrand?.brandName || 'General',
          scheduledDate: item.scheduledDate,
          title: item.title,
          topic: item.topic,
          platform: item.platform,
          writingStyle: item.writingStyle,
          status: 'idea',
          notes: item.notes,
          linkedContentId: '',
        });
      }

      const startDt = new Date(`${plannerStartDate}T00:00:00`);
      if (!Number.isNaN(startDt.getTime())) {
        setCurrentMonth(new Date(startDt.getFullYear(), startDt.getMonth(), 1));
        setSelectedDate(plannerStartDate);
      }

      setShowPlanner(false);
      setPlannerGoal('');
      setFeedback({
        type: 'success',
        text: `${items.length} ရက်စာ Content Calendar ကို ဖန်တီးသိမ်းဆည်းပြီးပါပြီ။`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'AI Calendar Plan မအောင်မြင်ပါ။',
      });
    } finally {
      setIsPlanning(false);
    }
  };

  const renderEntryCard = (entry: CalendarEntry) => {
    const PlatformIcon = getPlatformIcon(entry.platform);
    const statusInfo = STATUS_META[entry.status] || STATUS_META.idea;
    const StatusIcon = statusInfo.icon;
    const linkedPost = entry.linkedContentId
      ? contents.find((c) => c.id === entry.linkedContentId)
      : undefined;

    return (
      <div
        key={entry.id}
        className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.5)] space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
              <PlatformIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{entry.platform}</span>
              <span>·</span>
              <span className="font-mono">{entry.scheduledDate}</span>
            </div>
            <h4 className="text-sm font-semibold text-zinc-950 dark:text-white leading-relaxed">
              {entry.title}
            </h4>
          </div>

          <button
            type="button"
            onClick={() => void onUpdateStatus(entry.id, getNextStatus(entry.status))}
            title="Status ပြောင်းရန်"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border shrink-0 whitespace-nowrap cursor-pointer ${statusInfo.chipClass}`}
          >
            <StatusIcon className="w-3 h-3" aria-hidden="true" />
            <span>{statusInfo.label}</span>
          </button>
        </div>

        {(entry.topic || entry.notes) && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {entry.topic || entry.notes}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-white/[0.07]">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            {entry.brandNameSnapshot || 'General'}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {linkedPost && (
              <button
                type="button"
                onClick={() => onLoadSavedContent(linkedPost)}
                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-500/25 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>စာကြည့်</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onWriteInStudio(entry)}
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium text-[#B83324] dark:text-[#FF857D] bg-[#E2342D]/[0.08] dark:bg-[#E2342D]/15 border border-[#E2342D]/30 rounded-lg hover:bg-[#E2342D]/20 cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ရေးမည်</span>
            </button>
            <button
              type="button"
              aria-label="Edit entry"
              onClick={() => openEditModal(entry)}
              className="inline-flex items-center justify-center w-8 h-[34px] text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0D0C18] border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/90 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="w-5 h-5 text-[#E2342D] shrink-0" aria-hidden="true" />
          <h1 className="font-myanmar-serif text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white">
            Content Calendar
          </h1>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            ({entries.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#141322] border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <span>Cloud သိမ်းရန် Sign in</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPlannerBrandId(selectedBrandId);
              setPlannerStartDate(selectedDate || todayStr);
              setShowPlanner((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              showPlanner
                ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                : 'bg-white dark:bg-[#141322] text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-white/[0.12] hover:bg-zinc-50 dark:hover:bg-white/[0.06]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
            <span>AI စီစဉ်</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal(selectedDate || todayStr)}
            className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl shadow-[0_6px_16px_rgba(226,52,45,0.35)] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>ထည့်မည်</span>
          </button>
        </div>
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

      {/* AI Calendar Planner Drawer */}
      {showPlanner && (
        <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.1] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E2342D]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                AI Content Calendar Planner
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close planner"
              onClick={() => setShowPlanner(false)}
              className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.08] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Brand
              </label>
              <select
                value={plannerBrandId}
                onChange={(e) => setPlannerBrandId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              >
                <option value="">— General —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {formatBrandOptionLabel(b.brandName)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={plannerStartDate}
                onChange={(e) => setPlannerStartDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                ရက်အရေအတွက်
              </label>
              <select
                value={plannerDays}
                onChange={(e) => setPlannerDays(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              >
                <option value={5}>5 Days</option>
                <option value={7}>7 Days (1 Week)</option>
                <option value={14}>14 Days (2 Weeks)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Campaign (Optional)
              </label>
              <input
                type="text"
                value={plannerGoal}
                onChange={(e) => setPlannerGoal(e.target.value)}
                placeholder="ဥပမာ - Holiday Promo"
                className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isPlanning}
              onClick={() => void handleGeneratePlan()}
              className="inline-flex items-center gap-2 px-5 min-h-[42px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isPlanning ? 'စီစဉ်နေသည်...' : `${plannerDays} ရက်စာ ဖန်တီးမည်`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Month Switcher & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
            className="inline-flex items-center justify-center w-10 h-10 bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-zinc-700 dark:text-zinc-200" aria-hidden="true" />
          </button>
          <span className="min-w-[148px] text-center text-sm font-semibold text-zinc-950 dark:text-white">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
            className="inline-flex items-center justify-center w-10 h-10 bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-zinc-700 dark:text-zinc-200" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(todayStr);
            }}
            className="px-3 h-10 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            ယနေ့
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {brands.length > 0 && (
            <select
              aria-label="Filter by brand"
              value={filterBrandId}
              onChange={(e) => setFilterBrandId(e.target.value)}
              className="max-w-[200px] truncate min-h-[38px] px-3 py-1.5 text-base sm:text-xs bg-white dark:bg-[#141322] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-white/[0.1] rounded-xl"
            >
              <option value="ALL">Brand အားလုံး</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBrandOptionLabel(b.brandName)}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setFilterStatus('ALL')}
              className={`px-2.5 min-h-[36px] text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                filterStatus === 'ALL'
                  ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                  : 'bg-white dark:bg-[#141322] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.1]'
              }`}
            >
              အားလုံး
            </button>
            {(['idea', 'draft', 'ready', 'published'] as CalendarStatus[]).map((st) => {
              const info = STATUS_META[st];
              const Icon = info.icon;
              const active = filterStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                      : 'bg-white dark:bg-[#141322] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.1]'
                  }`}
                >
                  <Icon className="w-3 h-3" aria-hidden="true" />
                  <span>{info.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* DESKTOP 7-COLUMN CALENDAR GRID */}
      <div className="hidden md:block bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)]">
        <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-white/[0.08] bg-[#F8F7F5] dark:bg-[#19182B]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2.5 px-3 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 text-center border-r last:border-r-0 border-zinc-200/70 dark:border-white/[0.07]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {monthCells.map((cell) => {
            const dayEntries = entriesByDate[cell.dateStr] || [];
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;

            return (
              <div
                key={cell.dateStr}
                className={`group min-h-[124px] p-2 border-b border-r border-zinc-200/70 dark:border-white/[0.07] [&:nth-child(7n)]:border-r-0 flex flex-col gap-1.5 transition-colors ${
                  cell.inMonth ? 'bg-white dark:bg-[#141322]' : 'bg-zinc-50/70 dark:bg-[#0D0C18]/70'
                } ${isSelected ? 'ring-1 ring-inset ring-[#E2342D]/70 bg-[#E2342D]/[0.03] dark:bg-[#E2342D]/[0.06]' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`w-6 h-6 text-xs font-mono tabular-nums rounded-lg flex items-center justify-center cursor-pointer ${
                      isToday
                        ? 'bg-[#E2342D] text-white font-semibold'
                        : cell.inMonth
                        ? 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08]'
                        : 'text-zinc-400 dark:text-zinc-600'
                    }`}
                  >
                    {cell.dayNum}
                  </button>

                  <button
                    type="button"
                    aria-label={`Add post on ${cell.dateStr}`}
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      openCreateModal(cell.dateStr);
                    }}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center justify-center w-6 h-6 text-zinc-500 dark:text-zinc-400 hover:text-[#E2342D] hover:bg-zinc-100 dark:hover:bg-white/[0.08] rounded-md transition-opacity cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1 overflow-y-auto max-h-[86px]">
                  {dayEntries.map((entry) => {
                    const PlatformIcon = getPlatformIcon(entry.platform);
                    const statusInfo = STATUS_META[entry.status] || STATUS_META.idea;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => openEditModal(entry)}
                        className={`w-full text-left flex items-center gap-1.5 px-1.5 py-1 rounded-lg border text-[11px] hover:brightness-95 dark:hover:brightness-110 transition cursor-pointer ${statusInfo.chipClass}`}
                      >
                        <PlatformIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate font-medium">{entry.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MOBILE COMPACT MINI-GRID + SELECTED DAY AGENDA */}
      <div className="md:hidden space-y-4">
        <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-7 mb-1.5">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 text-center py-1"
              >
                {day.slice(0, 2)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const dayEntries = entriesByDate[cell.dateStr] || [];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`flex flex-col items-center justify-center h-11 rounded-xl text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#FF564F] to-[#C8231C] text-white font-semibold shadow-[0_4px_12px_rgba(226,52,45,0.4)]'
                      : isToday
                      ? 'bg-[#E2342D]/15 text-[#E2342D] font-semibold border border-[#E2342D]/40'
                      : cell.inMonth
                      ? 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08]'
                      : 'text-zinc-300 dark:text-zinc-600'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                    {dayEntries.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected
                            ? 'bg-white'
                            : (STATUS_META[e.status] || STATUS_META.idea).dotClass
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Agenda */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 font-mono">
              {selectedDate} ({selectedDateEntries.length})
            </h2>
            <button
              type="button"
              onClick={() => openCreateModal(selectedDate)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E2342D] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ဒီနေ့ထည့်</span>
            </button>
          </div>

          {selectedDateEntries.length === 0 ? (
            <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-xl p-5 text-center">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                ဤရက်အတွက် စီစဉ်ထားသော Content မရှိသေးပါ
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">{selectedDateEntries.map(renderEntryCard)}</div>
          )}
        </div>
      </div>

      {/* UPCOMING / MONTH SCHEDULE LIST */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
            {monthLabel} Schedule ({monthAgendaEntries.length})
          </h2>
        </div>

        {monthAgendaEntries.length === 0 ? (
          <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              ဤလအတွက် Content မရှိသေးပါ — “+ ထည့်မည်” သို့မဟုတ် “AI စီစဉ်” ဖြင့် စတင်ပါ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {monthAgendaEntries.map(renderEntryCard)}
          </div>
        )}
      </section>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveModal}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-white/[0.08]">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                {editingEntryId ? 'Calendar ပြင်ဆင်ရန်' : 'Content အချိန်ဇယား ထည့်ရန်'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.08] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                  <CalendarDays className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>ရက်စွဲ *</span>
                </label>
                <input
                  type="date"
                  required
                  value={formState.scheduledDate}
                  onChange={(e) => setFormState({ ...formState, scheduledDate: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                  <Building2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Brand</span>
                </label>
                <select
                  value={formState.brandProfileId}
                  onChange={(e) => {
                    const b = brands.find((item) => item.id === e.target.value);
                    setFormState({
                      ...formState,
                      brandProfileId: e.target.value,
                      brandNameSnapshot: b?.brandName || '',
                    });
                  }}
                  className="w-full min-h-[42px] px-3 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                >
                  <option value="">— General —</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {formatBrandOptionLabel(b.brandName)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                <FileText className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>ခေါင်းစဉ် *</span>
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.title}
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="ဥပမာ - Weekend Promotion Post"
                className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              />
            </div>

            <div>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                <PenTool className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Topic / Brief</span>
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.topic}
                value={formState.topic}
                onChange={(e) => setFormState({ ...formState, topic: e.target.value })}
                placeholder="ရေးသားမည့် အကြောင်းအရာ အသေးစိတ်..."
                className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <Share2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Platform</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PLATFORM_OPTIONS.map((opt) => {
                  const Icon = getPlatformIcon(opt.id);
                  const active = formState.platform === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormState({ ...formState, platform: opt.id })}
                      className={`inline-flex items-center gap-1.5 px-2.5 min-h-[36px] text-xs font-medium rounded-lg border cursor-pointer ${
                        active
                          ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                          : 'bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.1]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{opt.myanmarLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                  <Feather className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Writing Style</span>
                </label>
                <select
                  value={formState.writingStyle}
                  onChange={(e) => setFormState({ ...formState, writingStyle: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                >
                  {WRITING_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.myanmarLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                  <Link2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Link Saved Post</span>
                </label>
                <select
                  value={formState.linkedContentId}
                  onChange={(e) => setFormState({ ...formState, linkedContentId: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                >
                  <option value="">— မချိတ်ထားပါ —</option>
                  {contents.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Status
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['idea', 'draft', 'ready', 'published'] as CalendarStatus[]).map((st) => {
                  const info = STATUS_META[st];
                  const Icon = info.icon;
                  const active = formState.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFormState({ ...formState, status: st })}
                      className={`inline-flex items-center justify-center gap-1 min-h-[38px] px-2 text-xs font-medium rounded-lg border cursor-pointer ${
                        active
                          ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                          : 'bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.1]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{info.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Notes
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.calendarNotes}
                value={formState.notes}
                onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                placeholder="ပုံ/ဗီဒီယို အိုင်ဒီယာ (Optional)"
                className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl"
              />
            </div>

            <div className="pt-3 border-t border-zinc-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {editingEntryId && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleDeleteFromModal()}
                    className="inline-flex items-center gap-1 px-3 min-h-[42px] text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>ဖျက်မည်</span>
                  </button>
                )}
                {editingEntryId && (
                  <button
                    type="button"
                    onClick={() => {
                      onWriteInStudio({
                        id: editingEntryId,
                        ownerId: '',
                        ...formState,
                      });
                      setIsModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-3 min-h-[42px] text-xs font-medium text-[#E2342D] border border-[#E2342D]/35 rounded-xl hover:bg-[#E2342D]/10 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Studio ဖြင့်ရေး</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="ml-auto px-5 min-h-[44px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'သိမ်းနေ...' : 'သိမ်းဆည်းမည်'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
