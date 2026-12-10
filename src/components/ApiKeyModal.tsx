import { useState, useEffect, type FormEvent } from 'react';
import { KeyRound, ShieldCheck, X, Check, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'kalaung_custom_gemini_key';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ApiKeyModal({ isOpen, onClose }: ApiKeyModalProps) {
  const [keyValue, setKeyValue] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      try {
        const existing = localStorage.getItem(STORAGE_KEY) || '';
        setKeyValue(existing);
      } catch {
        // Ignore
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    try {
      const trimmed = keyValue.trim();
      if (trimmed) {
        localStorage.setItem(STORAGE_KEY, trimmed);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 1200);
    } catch {
      // Ignore
    }
  };

  const handleClear = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setKeyValue('');
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 1000);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-md bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-2xl p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#E2342D]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              ကိုယ်ပိုင် Gemini API Key ထည့်ရန်
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
          သင့်ကိုယ်ပိုင် Google Gemini API Key ကို ဤနေရာတွင် ထည့်သွင်းအသုံးပြုနိုင်ပါသည်။ Key ကို သင့် Browser ၏ LocalStorage တွင်သာ လုံခြုံစွာ သိမ်းဆည်းထားမည်ဖြစ်ပြီး Server သို့ တောင်းဆိုမှုတိုင်းတွင် အသုံးပြုသွားမည်ဖြစ်ပါသည်။
        </p>

        {saved && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>API Key ကို သိမ်းဆည်းပြီးပါပြီ။</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5">
            Gemini API Key (AIzaSy...)
          </label>
          <input
            type="password"
            value={keyValue}
            onChange={(e) => setKeyValue(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs font-mono bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {keyValue ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ဖျက်မည် (Default သုံးမည်)</span>
            </button>
          ) : (
            <span className="text-[11px] text-zinc-400">Default API Key အသုံးပြုနေသည်</span>
          )}

          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 px-5 min-h-[40px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>သိမ်းဆည်းမည်</span>
          </button>
        </div>
      </form>
    </div>
  );
}
