import { Menu } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { AppView } from '../types/triage';

interface TopBarProps {
  activeView: AppView;
  onOpenMobileMenu: () => void;
  onStartCheckIn: () => void;
  onOpenQuickMood: () => void;
}

const VIEW_TITLES: Record<AppView, string> = {
  overview: 'Overview',
  checkin: 'Adaptive Check-In',
  diversion: 'Diversion & Books',
  journal: 'Reflection Journal',
  resources: 'Support Resources',
};

export function TopBar({
  activeView,
  onOpenMobileMenu,
  onStartCheckIn,
  onOpenQuickMood,
}: TopBarProps) {
  const showCheckInCta = activeView !== 'checkin';

  return (
    <header className="sticky top-0 z-20 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
            aria-label="Open profile and context menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="font-medium text-slate-500 whitespace-nowrap shrink-0">
              SelfTriage
            </span>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-slate-900 truncate">
              {VIEW_TITLES[activeView]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          {showCheckInCta ? (
            <button
              type="button"
              onClick={onStartCheckIn}
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Start Check-In
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenQuickMood}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Back to Overview
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
