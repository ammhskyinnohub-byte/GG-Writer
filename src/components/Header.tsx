import type { User } from 'firebase/auth';
import { Archive, BookOpen, LogIn, LogOut, PenTool } from 'lucide-react';
import type { StudioTab } from '../types/studio';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  brandCount: number;
  libraryCount: number;
}

export function Header({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  brandCount,
  libraryCount,
}: HeaderProps) {
  const navItems: Array<{
    id: StudioTab;
    label: string;
    count?: number;
    icon: typeof PenTool;
  }> = [
    { id: 'studio', label: 'ရေးမည်', icon: PenTool },
    {
      id: 'brands',
      label: 'Brand Data',
      count: brandCount > 0 ? brandCount : undefined,
      icon: BookOpen,
    },
    {
      id: 'library',
      label: 'သိမ်းထားစာ',
      count: libraryCount > 0 ? libraryCount : undefined,
      icon: Archive,
    },
  ];

  return (
    <>
      <header className="relative md:sticky md:top-0 z-30 bg-[#F6F5F2]/95 backdrop-blur-md border-b border-zinc-200/90">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('studio')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83324] rounded py-1"
          >
            Kalaung Studio
          </button>

          {/* Zone 2: Clean single-line icon + short label nav (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-8 text-sm font-medium"
            aria-label="Primary Navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative inline-flex items-center gap-2 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83324] rounded ${
                    isActive
                      ? 'text-zinc-950 font-semibold'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="text-xs font-mono tabular-nums text-zinc-400">
                      ({item.count})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#B83324]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Install App + Account action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />

            {authLoading ? (
              <span className="text-xs text-zinc-400 whitespace-nowrap shrink-0">...</span>
            ) : user ? (
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="hidden sm:inline text-xs font-medium text-zinc-700 max-w-[140px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ထွက်မည်</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-white bg-[#141416] rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ဝင်မည်</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(15,23,42,0.04)]"
      >
        <div className="grid grid-cols-3 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer ${
                  isActive ? 'text-[#B83324] font-semibold' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-6 right-6 h-[2px] bg-[#B83324] rounded-b"
                  />
                )}
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.label}
                  {item.count !== undefined ? (
                    <span className="ml-1 font-mono tabular-nums text-[10px]">({item.count})</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
