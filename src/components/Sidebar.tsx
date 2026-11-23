import { BookOpen, Compass, HeartHandshake, LayoutDashboard, NotebookPen, X } from 'lucide-react';
import { ETHNIC_CONTEXT_GUIDES, GENDER_LENS_GUIDES } from '../data/stageCatalog';
import type {
  AgeBracketId,
  AppView,
  EthnicBackgroundId,
  GenderIdentity,
  StageProfile,
} from '../types/triage';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  exactAge: number;
  onChangeAge: (age: number) => void;
  currentStage: StageProfile;
  allStages: StageProfile[];
  onChangeStage: (stageId: AgeBracketId) => void;
  gender: GenderIdentity;
  onChangeGender: (gender: GenderIdentity) => void;
  ethnicBackground: EthnicBackgroundId;
  onChangeEthnicBackground: (ethnic: EthnicBackgroundId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'checkin', label: 'Adaptive Check-In', icon: Compass },
  { id: 'diversion', label: 'Diversion & Books', icon: BookOpen },
  { id: 'journal', label: 'Reflection Journal', icon: NotebookPen },
  { id: 'resources', label: 'Support Resources', icon: HeartHandshake },
];

export function Sidebar({
  activeView,
  onSelectView,
  exactAge,
  onChangeAge,
  currentStage,
  allStages,
  onChangeStage,
  gender,
  onChangeGender,
  ethnicBackground,
  onChangeEthnicBackground,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-white border-r border-slate-200 px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-2 pb-6 border-b border-slate-100">
          <button
            type="button"
            onClick={() => {
              onSelectView('overview');
              onCloseMobile();
            }}
            className="text-left focus-visible:outline-none"
          >
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
              SelfTriage
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-50 text-teal-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-teal-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <label
            htmlFor="sidebar-exact-age"
            className="text-xs font-medium text-slate-500"
          >
            Exact Age
          </label>
          <input
            id="sidebar-exact-age"
            type="number"
            min={12}
            max={95}
            value={exactAge}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (!Number.isNaN(val)) {
                onChangeAge(Math.min(95, Math.max(12, val)));
              }
            }}
            className="w-20 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="sidebar-stage-select"
            className="block px-1 text-xs font-medium text-slate-500"
          >
            Developmental Stage
          </label>
          <select
            id="sidebar-stage-select"
            value={currentStage.id}
            onChange={(e) => onChangeStage(e.target.value as AgeBracketId)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-700 focus:bg-white"
          >
            {allStages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.ageRange})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sidebar-gender-select"
            className="block px-1 text-xs font-medium text-slate-500"
          >
            Gender Lens
          </label>
          <select
            id="sidebar-gender-select"
            value={gender}
            onChange={(e) => onChangeGender(e.target.value as GenderIdentity)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-700 focus:bg-white"
          >
            {GENDER_LENS_GUIDES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sidebar-ethnic-select"
            className="block px-1 text-xs font-medium text-slate-500"
          >
            Cultural / Ethnic Context
          </label>
          <select
            id="sidebar-ethnic-select"
            value={ethnicBackground}
            onChange={(e) =>
              onChangeEthnicBackground(e.target.value as EthnicBackgroundId)
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-700 focus:bg-white"
          >
            {ETHNIC_CONTEXT_GUIDES.map((eth) => (
              <option key={eth.id} value={eth.id}>
                {eth.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
