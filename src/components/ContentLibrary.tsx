import { useMemo, useState } from 'react';
import { Archive, ArrowUpRight, Check, Copy, LogIn, Search, Star, Trash2 } from 'lucide-react';
import {
  formatBrandOptionLabel,
  type BrandProfile,
  type GeneratedContent,
} from '../types/studio';

interface ContentLibraryProps {
  contents: GeneratedContent[];
  brands: BrandProfile[];
  isSignedIn: boolean;
  onRequestSignIn: () => void;
  onLoadIntoStudio: (content: GeneratedContent) => void;
  onToggleFavorite: (contentId: string, nextValue: boolean) => Promise<void>;
  onDeleteContent: (contentId: string) => Promise<void>;
}

export function ContentLibrary({
  contents,
  brands,
  isSignedIn,
  onRequestSignIn,
  onLoadIntoStudio,
  onToggleFavorite,
  onDeleteContent,
}: ContentLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredContents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contents.filter((item) => {
      if (filterMode === 'favorites' && !item.isFavorite) return false;
      if (brandFilter !== 'all' && item.brandProfileId !== brandFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.brandNameSnapshot.toLowerCase().includes(q)
      );
    });
  }, [contents, filterMode, brandFilter, searchQuery]);

  const handleCopy = async (item: GeneratedContent) => {
    const text = [item.hook, item.body, item.cta, item.hashtags?.join(' ')].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200/90 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <Archive className="w-5 h-5 text-[#E2342D] shrink-0" aria-hidden="true" />
          <h1 className="font-myanmar-serif text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white">
            သိမ်းထားသော Content များ ({contents.length})
          </h1>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Google ဖြင့် ဝင်မည်</span>
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
          <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-zinc-200/60 dark:bg-[#141322] rounded-xl border border-zinc-200/90 dark:border-white/[0.1] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[38px] sm:min-h-[32px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              အားလုံး ({contents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className={`inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[32px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'favorites'
                  ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Star className="w-3 h-3" aria-hidden="true" />
              <span>({contents.filter((c) => c.isFavorite).length})</span>
            </button>
          </div>

          <select
            aria-label="Filter by Brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="w-full sm:w-auto sm:max-w-[220px] truncate min-h-[42px] sm:min-h-[38px] px-3.5 py-2 text-base sm:text-xs bg-white dark:bg-[#141322] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
          >
            <option value="all">Brand အားလုံး</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {formatBrandOptionLabel(b.brandName)}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ရှာဖွေရန်..."
            className="w-full min-h-[44px] sm:min-h-[38px] pl-10 pr-3.5 py-2 text-base sm:text-xs bg-white dark:bg-[#141322] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
          />
        </div>
      </div>

      {/* Content Grid */}
      {filteredContents.length === 0 ? (
        <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">သိမ်းဆည်းထားသော Content မရှိသေးပါ</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredContents.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.6)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed truncate">
                      {item.brandNameSnapshot || 'General'} · {item.platform} · {item.length}
                    </p>
                    <h2 className="text-base font-semibold text-zinc-950 dark:text-white leading-relaxed truncate">
                      {item.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label={item.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                    onClick={() => onToggleFavorite(item.id, !item.isFavorite)}
                    className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
                      item.isFavorite
                        ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/15'
                        : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={item.isFavorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {item.hook && (
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-relaxed">
                    {item.hook}
                  </p>
                )}

                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3 whitespace-pre-line">
                  {item.body}
                </p>

                {item.hashtags?.length > 0 && (
                  <p className="text-[11px] font-mono text-[#B83324] dark:text-[#FF7A73] truncate">
                    {item.hashtags.join(' ')}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-300 dark:border-white/[0.12] rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    {copiedId === item.id ? (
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
                    onClick={() => onDeleteContent(item.id)}
                    aria-label="Delete saved content"
                    className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadIntoStudio(item)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2 text-xs font-medium text-[#E2342D] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <span>Studio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
