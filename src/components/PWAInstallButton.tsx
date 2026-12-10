import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Kalaung Studio App"
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-[#B83324] dark:text-[#FF7A73] bg-[#B83324]/[0.08] dark:bg-[#E2342D]/[0.15] border border-[#B83324]/30 dark:border-[#E2342D]/40 rounded-xl hover:bg-[#B83324]/[0.14] dark:hover:bg-[#E2342D]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install on iPhone or iPad"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-[#B83324] dark:text-[#FF7A73] bg-[#B83324]/[0.08] dark:bg-[#E2342D]/[0.15] border border-[#B83324]/30 dark:border-[#E2342D]/40 rounded-xl hover:bg-[#B83324]/[0.14] dark:hover:bg-[#E2342D]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm bg-white dark:bg-[#141322] border border-zinc-200 dark:border-white/[0.1] rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#E2342D]" aria-hidden="true" />
                  <h3 id="ios-install-title" className="text-sm font-semibold text-zinc-950 dark:text-white">
                    iPhone / iPad တွင် Install လုပ်ရန်
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setShowIOSGuide(false)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.08]">
                  <Share className="w-4 h-4 text-[#E2342D] shrink-0" aria-hidden="true" />
                  <span>
                    ၁။ Safari အောက်ခြေရှိ <strong className="text-zinc-950 dark:text-white">Share</strong> ခလုတ်ကို နှိပ်ပါ
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.08]">
                  <PlusSquare className="w-4 h-4 text-[#E2342D] shrink-0" aria-hidden="true" />
                  <span>
                    ၂။ <strong className="text-zinc-950 dark:text-white">Add to Home Screen</strong> ကို ရွေးပါ
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] text-xs font-semibold text-white bg-gradient-to-r from-[#E2342D] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer"
              >
                နားလည်ပါပြီ
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
