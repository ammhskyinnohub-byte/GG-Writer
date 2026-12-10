import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  FileText,
  PenTool,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  formatBrandOptionLabel,
  type BrandProfile,
  type CalendarEntry,
  type GeneratedContent,
} from '../types/studio';

interface StudioHomeProps {
  userName?: string | null;
  brands: BrandProfile[];
  selectedBrandId: string;
  contents: GeneratedContent[];
  calendarEntries: CalendarEntry[];
  onSelectBrand: (brandId: string) => void;
  onQuickPromptSubmit: (prompt: string) => void;
  onOpenWrite: () => void;
  onOpenRewrite: () => void;
  onOpenBrands: () => void;
  onOpenCalendar: () => void;
  onOpenLibrary: () => void;
  onLoadContent: (content: GeneratedContent) => void;
  onWriteFromCalendar: (entry: CalendarEntry) => void;
}

export function StudioHome({
  userName,
  brands,
  selectedBrandId,
  contents,
  calendarEntries,
  onSelectBrand,
  onQuickPromptSubmit,
  onOpenWrite,
  onOpenRewrite,
  onOpenBrands,
  onOpenCalendar,
  onOpenLibrary,
  onLoadContent,
  onWriteFromCalendar,
}: StudioHomeProps) {
  const [quickPrompt, setQuickPrompt] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) {
      onOpenWrite();
      return;
    }
    const promptText = quickPrompt.trim();
    setQuickPrompt('');
    onQuickPromptSubmit(promptText);
  };

  const greetingLabel = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'မင်္ဂလာနံနက်ခင်းပါ';
    if (hour < 17) return 'မင်္ဂလာနေ့လယ်ခင်းပါ';
    return 'မင်္ဂလာညနေခင်းပါ';
  })();

  const recentContents = contents.slice(0, 4);
  const upcomingEntries = calendarEntries.slice(0, 4);

  const aiTools = [
    {
      id: 'write',
      title: 'Write',
      subtitle: 'Content အသစ်ရေးရန်',
      icon: PenTool,
      gradient: 'from-[#6366F1] via-[#5355E8] to-[#3B3CC9]',
      shadow: 'shadow-[0_12px_28px_-8px_rgba(99,102,241,0.5)]',
      onClick: onOpenWrite,
    },
    {
      id: 'rewrite',
      title: 'Rewrite',
      subtitle: 'စာသား ပြန်ပြင်ရေးရန်',
      icon: RefreshCw,
      gradient: 'from-[#FF6B72] via-[#EF4444] to-[#C8231C]',
      shadow: 'shadow-[0_12px_28px_-8px_rgba(226,52,45,0.5)]',
      onClick: onOpenRewrite,
    },
    {
      id: 'brands',
      title: 'Brand Data',
      subtitle: `${brands.length > 0 ? `${brands.length} Brands` : 'Brand အချက်အလက်'}`,
      icon: BookOpen,
      gradient: 'from-[#8E8DF2] via-[#7175EE] to-[#5661E5]',
      shadow: 'shadow-[0_12px_28px_-8px_rgba(113,117,238,0.45)]',
      onClick: onOpenBrands,
    },
    {
      id: 'calendar',
      title: 'Calendar',
      subtitle: `${calendarEntries.length > 0 ? `${calendarEntries.length} Posts` : 'အချိန်ဇယား'}`,
      icon: CalendarDays,
      gradient: 'from-[#ED64DC] via-[#D63FE0] to-[#A91ED1]',
      shadow: 'shadow-[0_12px_28px_-8px_rgba(214,63,224,0.45)]',
      onClick: onOpenCalendar,
    },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN (PC 7 cols / Mobile Full): Greeting + Quick Prompt + 4 Vibrant AI Tools */}
        <section className="lg:col-span-7 space-y-6">
          {/* Greeting + Active Brand Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-2.5">
              <p className="text-xs sm:text-sm font-medium text-[#E2342D] tracking-wide leading-relaxed">
                {userName ? `${greetingLabel}, ${userName}` : greetingLabel}
              </p>
              <h1 className="font-myanmar-serif text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white leading-[1.65] pt-0.5 [text-wrap:balance]">
                ဘာတွေရေးကြမလဲ?
              </h1>
            </div>

            {brands.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <Building2 className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
                <select
                  aria-label="Active Brand"
                  value={selectedBrandId}
                  onChange={(e) => onSelectBrand(e.target.value)}
                  className="max-w-[210px] sm:max-w-[220px] truncate min-h-[38px] px-3 py-1.5 text-base sm:text-xs bg-white dark:bg-[#141322] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/40"
                >
                  <option value="">General Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {formatBrandOptionLabel(b.brandName)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Quick Prompt Search Bar */}
          <form onSubmit={handleSubmit} className="relative group">
            <div className="flex items-center gap-2 bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.1] rounded-2xl p-2 pl-4 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.45)] focus-within:border-[#E2342D] dark:focus-within:border-[#E2342D]/70 transition-colors">
              <Search
                className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="ရေးချင်တဲ့ Topic ကို ရိုက်ထည့်ပါ..."
                className="flex-1 min-h-[40px] bg-transparent text-base sm:text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Generate with prompt"
                className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-gradient-to-r from-[#FF564F] to-[#C8231C] text-white text-xs font-semibold shadow-[0_6px_16px_rgba(226,52,45,0.4)] hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">ရေးမည်</span>
              </button>
            </div>
          </form>

          {/* 4 Vibrant Gradient AI Tools Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                AI Tools
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              {aiTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={tool.onClick}
                    className={`group relative overflow-hidden rounded-2xl p-5 sm:p-6 min-h-[136px] sm:min-h-[156px] flex flex-col items-center justify-center text-center gap-2.5 bg-gradient-to-br ${tool.gradient} ${tool.shadow} text-white hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-white/15 blur-xl group-hover:scale-110 transition-transform"
                    />
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-base sm:text-lg font-semibold tracking-tight leading-relaxed">
                        {tool.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-white/90 leading-relaxed">
                        {tool.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (PC 5 cols / Mobile Stacked): Recent Activity & Upcoming Calendar */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Recent Activity */}
          <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Recent Activity
              </h2>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#E2342D] dark:hover:text-[#FF6B65] cursor-pointer"
              >
                <span>See All</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentContents.length === 0 ? (
              <div className="rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    ပထမဆုံး Content တစ်ပုဒ် စတင်ရေးကြည့်ပါ
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    သိမ်းဆည်းထားသော စာများ ဤနေရာတွင် ပေါ်လာပါမည်
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWrite}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E2342D]/15 text-[#E2342D] shrink-0 cursor-pointer hover:bg-[#E2342D]/25"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentContents.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onLoadContent(item)}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.07] hover:border-[#E2342D]/50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white dark:bg-[#19182C] border border-zinc-200/80 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300 shrink-0">
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs sm:text-sm font-medium text-zinc-950 dark:text-zinc-100 leading-relaxed truncate">
                        {item.title || item.topic}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed truncate">
                        {item.brandNameSnapshot || 'General'} · {item.platform}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Calendar */}
          <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Upcoming Schedule
              </h2>
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#E2342D] dark:hover:text-[#FF6B65] cursor-pointer"
              >
                <span>Calendar</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {upcomingEntries.length === 0 ? (
              <div className="rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Calendar ထဲတွင် Post အချိန်ဇယား မရှိသေးပါ
                </p>
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="text-xs font-medium text-[#E2342D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + စီစဉ်မည်
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onWriteFromCalendar(entry)}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.07] hover:border-[#E2342D]/50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E2342D]/12 text-[#E2342D] shrink-0">
                      <CalendarDays className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-medium text-zinc-950 dark:text-zinc-100 truncate">
                        {entry.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate mt-0.5">
                        {entry.scheduledDate} · {entry.platform}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#E2342D] whitespace-nowrap shrink-0">
                      ရေးမည်
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
