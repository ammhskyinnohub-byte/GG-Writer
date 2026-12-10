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
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-[#B83324] bg-[#B83324]/[0.08] border border-[#B83324]/30 rounded-lg hover:bg-[#B83324]/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-[#B83324] bg-[#B83324]/[0.08] border border-[#B83324]/30 rounded-lg hover:bg-[#B83324]/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
          >
            <div className="w-full max-w-sm bg-white border border-zinc-200 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#B83324]" aria-hidden="true" />
                  <h3 id="ios-install-title" className="text-sm font-semibold text-zinc-950">
                    iPhone / iPad တွင် Install လုပ်ရန်
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setShowIOSGuide(false)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-700">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] border border-zinc-200/80">
                  <Share className="w-4 h-4 text-[#B83324] shrink-0" aria-hidden="true" />
                  <span>
                    ၁။ Safari အောက်ခြေရှိ <strong className="text-zinc-950">Share</strong> ခလုတ်ကို နှိပ်ပါ
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F7F5] border border-zinc-200/80">
                  <PlusSquare className="w-4 h-4 text-[#B83324] shrink-0" aria-hidden="true" />
                  <span>
                    ၂။ <strong className="text-zinc-950">Add to Home Screen</strong> ကို ရွေးပါ
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] text-xs font-medium text-white bg-[#141416] rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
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
