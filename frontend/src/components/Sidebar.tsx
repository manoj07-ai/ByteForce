import {
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  Target,
} from 'lucide-react';
import type { TabId } from '../types/education';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onScrollToCompetencies: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  highRiskClusterCount: number;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  onScrollToCompetencies,
  collapsed,
  onToggleCollapse,
  highRiskClusterCount,
}: SidebarProps) {
  const navItems: {
    id: string;
    label: string;
    icon: typeof LayoutDashboard;
    active: boolean;
    badge?: number;
    onClick: () => void;
  }[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      active: activeTab === 'overview',
      onClick: () => onSelectTab('overview'),
    },
    {
      id: 'regional',
      label: 'Schools & Regions',
      icon: MapPin,
      active: activeTab === 'regional',
      onClick: () => onSelectTab('regional'),
    },
    {
      id: 'competencies',
      label: 'Competencies & Gender',
      icon: BarChart3,
      active: false,
      onClick: () => {
        onSelectTab('overview');
        setTimeout(onScrollToCompetencies, 60);
      },
    },
    {
      id: 'watchlist',
      label: 'Early-Warning Alerts',
      icon: AlertTriangle,
      active: activeTab === 'watchlist',
      badge: highRiskClusterCount > 0 ? highRiskClusterCount : undefined,
      onClick: () => onSelectTab('watchlist'),
    },
    {
      id: 'interventions',
      label: 'Interventions',
      icon: Target,
      active: activeTab === 'interventions',
      onClick: () => onSelectTab('interventions'),
    },
  ];

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#EAECEF] bg-white transition-all duration-200 md:flex ${
        collapsed ? 'w-[72px]' : 'w-[228px]'
      }`}
    >
      {/* Brand mark */}
      <div
        className={`flex h-16 items-center border-b border-[#EAECEF]/70 px-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <button
          onClick={() => onSelectTab('overview')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
          title="ACSEL Datathon 2026"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316] ring-1 ring-[#F97316]/20">
            <GraduationCap className="h-5 w-5" strokeWidth={2.1} />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#10B981] ring-2 ring-white" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="text-[14px] font-bold tracking-tight text-[#111827]">
                ACSEL <span className="text-[#F97316]">2026</span>
              </div>
              <div className="text-[10px] font-medium text-[#6B7280]">
                Early-Warning EWS
              </div>
            </div>
          )}
        </button>
      </div>

      {/* Nav icons */}
      <nav className="flex flex-1 flex-col gap-1.5 px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={item.onClick}
              title={collapsed ? item.label : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13px] font-medium transition-all ${
                collapsed ? 'justify-center' : 'justify-start'
              } ${
                item.active
                  ? 'bg-[#F7F8FA] text-[#111827] shadow-[inset_0_0_0_1px_#E5E7EB]'
                  : 'text-[#6B7280] hover:bg-[#F7F8FA]/80 hover:text-[#111827]'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  item.active
                    ? 'text-[#111827]'
                    : 'text-[#6B7280] group-hover:text-[#111827]'
                }`}
                strokeWidth={item.active ? 2.2 : 1.8}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}

              {item.badge !== undefined && (
                <span
                  className={`tabular-nums flex items-center justify-center rounded-full bg-[#EF4444] text-[10px] font-semibold text-white ${
                    collapsed
                      ? 'absolute right-1.5 top-1.5 h-4 min-w-[16px] px-1'
                      : 'ml-auto h-5 min-w-[20px] px-1.5'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom collapse toggle */}
      <div className="border-t border-[#EAECEF]/70 p-3">
        <button
          onClick={onToggleCollapse}
          className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-medium text-[#6B7280] transition hover:bg-[#F7F8FA] hover:text-[#111827] ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {!collapsed && <span>Collapse panel</span>}
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
