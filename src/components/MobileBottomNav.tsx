import {
  BookOpen,
  Compass,
  HeartHandshake,
  LayoutDashboard,
  NotebookPen,
} from 'lucide-react';
import type { AppView } from '../types/triage';

interface MobileBottomNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const MOBILE_TABS: Array<{
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'checkin', label: 'Check-In', icon: Compass },
  { id: 'diversion', label: 'Divert', icon: BookOpen },
  { id: 'journal', label: 'Journal', icon: NotebookPen },
  { id: 'resources', label: 'Support', icon: HeartHandshake },
];

export function MobileBottomNav({
  activeView,
  onSelectView,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-sm pb-safe pl-safe pr-safe lg:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-teal-800'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  isActive ? 'text-teal-700' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
