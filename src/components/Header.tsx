import type { User } from 'firebase/auth';
import {
  Archive,
  BookOpen,
  CalendarDays,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  PenTool,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { StudioTab } from '../types/studio';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenApiKeyModal: () => void;
  brandCount: number;
  styleCount: number;
  calendarCount: number;
  libraryCount: number;
}

export function Header({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  isDark,
  onToggleTheme,
  onOpenApiKeyModal,
  brandCount,
  styleCount,
  calendarCount,
  libraryCount,
}: HeaderProps) {
  const navItems: Array<{
    id: StudioTab;
    label: string;
    mobileLabel: string;
    count?: number;
    icon: typeof Home;
  }> = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
    { id: 'studio', label: 'Write', mobileLabel: 'Write', icon: PenTool },
    {
      id: 'brands',
      label: 'Brand Data',
      mobileLabel: 'Brands',
      count: brandCount > 0 ? brandCount : undefined,
      icon: BookOpen,
    },
    {
      id: 'style',
      label: 'Writing Style',
      mobileLabel: 'Style',
      count: styleCount > 0 ? styleCount : undefined,
      icon: Sparkles,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      mobileLabel: 'Calendar',
      count: calendarCount > 0 ? calendarCount : undefined,
      icon: CalendarDays,
    },
    {
      id: 'library',
      label: 'Library',
      mobileLabel: 'Library',
      count: libraryCount > 0 ? libraryCount : undefined,
      icon: Archive,
    },
  ];

  return (
    <>
      <header className="relative md:sticky md:top-0 z-30 bg-[#F6F5F2]/90 dark:bg-[#0B0A14]/85 backdrop-blur-xl border-b border-zinc-200/90 dark:border-white/[0.08]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="inline-flex items-center gap-2 font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2342D] rounded py-1"
          >
            <span className="font-myanmar-serif tracking-normal text-lg sm:text-xl font-bold inline-flex items-center pt-0.5">ကလောင်</span>
          </button>

          {/* Zone 2: Clean single-line icon + short label nav (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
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
                  className={`relative inline-flex items-center gap-2 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2342D] rounded ${
                    isActive
                      ? 'text-zinc-950 dark:text-white font-semibold'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#E2342D]' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500">
                      ({item.count})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E2342D] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + API Key + Install App + Account action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Light Mode' : 'Dark Mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white dark:bg-[#161526] border border-zinc-200 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-white/25 transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-700" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenApiKeyModal}
              aria-label="Gemini API Key Settings"
              title="ကိုယ်ပိုင် Gemini API Key ထည့်ရန်"
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white dark:bg-[#161526] border border-zinc-200 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-200 hover:border-[#E2342D]/50 dark:hover:border-[#E2342D]/50 hover:text-[#E2342D] transition-colors shrink-0 cursor-pointer text-xs font-medium"
            >
              <KeyRound className="w-4 h-4 text-[#E2342D]" aria-hidden="true" />
              <span className="hidden sm:inline">API Key</span>
            </button>

            <PWAInstallButton />

            {authLoading ? (
              <span className="text-xs text-zinc-400 whitespace-nowrap shrink-0">...</span>
            ) : user ? (
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="hidden lg:inline text-xs font-medium text-zinc-700 dark:text-zinc-300 max-w-[140px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-[#161526] border border-zinc-300 dark:border-white/[0.1] rounded-xl hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">ထွက်မည်</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[38px] sm:min-h-[36px] text-xs font-medium text-white bg-gradient-to-r from-[#E2342D] to-[#C8231C] rounded-xl hover:brightness-110 shadow-[0_4px_14px_rgba(226,52,45,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ဝင်မည်</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Glass Bottom Navigation Dock */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-2 left-3 right-3 z-40 pb-[env(safe-area-inset-bottom)] pointer-events-none"
      >
        <div className="pointer-events-auto grid grid-cols-6 items-center h-14 px-1.5 rounded-2xl bg-white/90 dark:bg-[#18172B]/90 backdrop-blur-xl border border-zinc-200/90 dark:border-white/[0.12] shadow-[0_12px_32px_rgba(0,0,0,0.22)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => onSelectTab(item.id)}
                className="flex flex-col items-center justify-center min-h-[44px] cursor-pointer"
              >
                <span
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl transition-all ${
                    isActive
                      ? 'bg-gradient-to-br from-[#FF564F] to-[#C8231C] text-white shadow-[0_6px_16px_rgba(226,52,45,0.45)]'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
