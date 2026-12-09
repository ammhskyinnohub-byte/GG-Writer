import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Copy, Search, Star, Trash2 } from 'lucide-react';
import type { BrandProfile, GeneratedContent } from '../types/studio';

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
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-[#C83E2B] mb-1.5">Saved Content Archive</p>
          <h1 className="font-myanmar-serif text-2xl sm:text-3xl font-semibold text-zinc-900">
            သိမ်းဆည်းထားသော Content များ ({contents.length})
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            ရေးသားသိမ်းဆည်းထားသမျှ မြန်မာ Content များကို ပြန်လည်ရှာဖွေခြင်း၊ Copy ကူးခြင်းနှင့်
            စတူဒီယိုထဲသို့ ပြန်ဖွင့်ပြင်ဆင်ခြင်းများ ပြုလုပ်နိုင်ပါသည်။
          </p>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="px-4 py-2.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cloud Library ကြည့်ရန် Google ဖြင့် ဝင်မည်
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg border border-zinc-200">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filterMode === 'all' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
              }`}
            >
              အားလုံး ({contents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filterMode === 'favorites' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
              }`}
            >
              အကြိုက်ဆုံး ({contents.filter((c) => c.isFavorite).length})
            </button>
          </div>

          <select
            aria-label="Filter by Brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30"
          >
            <option value="all">Brand အားလုံး</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.brandName}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ခေါင်းစဉ် သို့မဟုတ် စာသား ရှာဖွေရန်..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30"
          />
        </div>
      </div>

      {/* Content Grid */}
      {filteredContents.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-zinc-900">
            သိမ်းဆည်းထားသော Content မတွေ့ရှိသေးပါ
          </p>
          <p className="text-xs text-zinc-500">
            Content Studio တွင် စာသားအသစ်ရေးသားပြီး &ldquo;သိမ်းဆည်းမည်&rdquo; ကို နှိပ်ပါက ဤနေရာတွင်
            ပေါ်လာပါမည်။
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredContents.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 truncate">
                      {item.brandNameSnapshot || 'General'} · {item.platform} · {item.writingStyle} ·{' '}
                      {item.length}
                    </p>
                    <h2 className="text-base font-semibold text-zinc-900 mt-1 leading-snug">
                      {item.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label={item.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                    onClick={() => onToggleFavorite(item.id, !item.isFavorite)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                      item.isFavorite
                        ? 'text-amber-500 bg-amber-50'
                        : 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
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
                  <p className="text-sm font-medium text-zinc-900 line-clamp-2">{item.hook}</p>
                )}

                <p className="text-xs text-zinc-600 leading-relaxed line-clamp-4 whitespace-pre-line">
                  {item.body}
                </p>

                {item.hashtags?.length > 0 && (
                  <p className="text-[11px] font-mono text-[#C83E2B] truncate">
                    {item.hashtags.join(' ')}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-zinc-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    {copiedId === item.id ? (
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
                    onClick={() => onDeleteContent(item.id)}
                    aria-label="Delete saved content"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadIntoStudio(item)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#C83E2B] hover:underline cursor-pointer"
                >
                  <span>Studio တွင် ပြန်ဖွင့်မည်</span>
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
