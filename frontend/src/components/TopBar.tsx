import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  ChevronDown,
  ChevronRight,
  Globe2,
  ShieldCheck,
  UserCheck,
  GraduationCap,
} from 'lucide-react';
import { workspace, switchWorkspace, EDUCATION_HIERARCHY } from '../data/education';
import type { RegionSelection, TabId, UserRole } from '../types/education';
import { getRegionBreadcrumbNames } from '../utils/analytics';

interface TopBarProps {
  region: RegionSelection;
  onChangeRegion: (next: RegionSelection) => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  highRiskClusters: {
    id: string;
    name: string;
    blockName: string;
    genderGap: number;
    masteryRate: number;
    divisionId: string;
    districtId: string;
    blockId: string;
  }[];
  onNavigateTab: (tab: TabId) => void;
}

const ROLE_OPTIONS: { role: UserRole; desc: string; initials: string; icon: typeof ShieldCheck; color: string }[] = [
  {
    role: 'Divisional Office',
    desc: 'All districts in one division',
    initials: 'DO',
    icon: ShieldCheck,
    color: 'bg-[#111827] text-white',
  },
  {
    role: 'Block Officer',
    desc: 'All schools in one district',
    initials: 'BO',
    icon: UserCheck,
    color: 'bg-[#8B5CF6] text-white',
  },
  {
    role: 'Teacher',
    desc: 'Students in one school',
    initials: 'TR',
    icon: GraduationCap,
    color: 'bg-[#F97316] text-white',
  },
];

export function TopBar({
  region,
  onChangeRegion,
  role,
  onChangeRole,
  highRiskClusters,
  onNavigateTab,
}: TopBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const names = getRegionBreadcrumbNames(region);
  const activeDiv = EDUCATION_HIERARCHY.find((d) => d.id === region.divisionId);
  const districts = activeDiv
    ? activeDiv.districts
    : EDUCATION_HIERARCHY.flatMap((d) => d.districts);
  const activeDist = districts.find((d) => d.id === region.districtId);
  const blocks = activeDist ? activeDist.blocks : districts.flatMap((d) => d.blocks);
  const activeBlk = blocks.find((b) => b.id === region.blockId);
  const clusters = activeBlk ? activeBlk.clusters : blocks.flatMap((b) => b.clusters);

  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.role === role) ?? ROLE_OPTIONS[0];

  const toggleMenu = (name: string) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  return (
    <header
      ref={containerRef}
      className="sticky top-0 z-30 flex min-h-16 py-2 items-center justify-between gap-4 border-b border-[#EAECEF] bg-white/95 px-4 backdrop-blur-sm md:px-7"
    >
      {/* Administrative Breadcrumb Drill-Down */}
      <div className="flex min-w-0 flex-wrap items-center gap-1 text-[13px]">
        <Globe2 className="h-4 w-4 text-[#F97316]" />
        <label className="flex items-center gap-2 rounded-lg bg-gray-50 px-2 py-1">
          <span className="text-xs text-gray-500">{role === 'Divisional Office' ? 'Andhra Pradesh' : role === 'Teacher' ? 'Demo school' : 'Demo district'}</span>
          <select aria-label="Demo assignment" value={workspace.assignment}
            onChange={event => switchWorkspace(role,event.target.value)}
            className="cursor-pointer bg-transparent font-semibold">
            {workspace.choices.map(key => <option key={key}>{key}</option>)}
          </select>
        </label>
        {role === 'Divisional Office' && <>
        {/* District */}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
        <div className="relative">
          <button
            onClick={() => toggleMenu('district')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition ${
              region.districtId !== 'all' && region.blockId === 'all'
                ? 'bg-[#F7F8FA] text-[#111827]'
                : 'text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827]'
            }`}
          >
            <span className="max-w-[115px] truncate">{names.districtName}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
          {openMenu === 'district' && (
            <div className="animate-fade-in absolute left-0 top-full mt-1.5 w-48 rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-lg">
              <button
                onClick={() => {
                  onChangeRegion({
                    ...region,
                    districtId: 'all',
                    blockId: 'all',
                    clusterId: 'all',
                  });
                  setOpenMenu(null);
                }}
                className={`flex w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                  region.districtId === 'all'
                    ? 'bg-[#111827] font-medium text-white'
                    : 'text-[#374151] hover:bg-[#F7F8FA]'
                }`}
              >
                All Districts
              </button>
              {districts.map((dist) => (
                <button
                  key={dist.id}
                  onClick={() => {
                    onChangeRegion({
                      divisionId: dist.divisionId,
                      districtId: dist.id,
                      blockId: 'all',
                      clusterId: 'all',
                    });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                    region.districtId === dist.id
                      ? 'bg-[#111827] font-medium text-white'
                      : 'text-[#374151] hover:bg-[#F7F8FA]'
                  }`}
                >
                  {dist.name}
                </button>
              ))}
            </div>
          )}
        </div>

        </>}
        {role !== 'Teacher' && <>
        {/* Block */}
        <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#9CA3AF] sm:block" />
        <div className="relative">
          <button
            onClick={() => toggleMenu('block')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition ${
              region.blockId !== 'all' && region.clusterId === 'all'
                ? 'bg-[#F7F8FA] text-[#111827]'
                : 'text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827]'
            }`}
          >
            <span title={names.blockName} className="max-w-[260px] whitespace-normal text-left">{names.blockName}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
          {openMenu === 'block' && (
            <div className="animate-fade-in absolute left-0 top-full mt-1.5 max-h-64 w-52 overflow-y-auto rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-lg">
              <button
                onClick={() => {
                  onChangeRegion({ ...region, blockId: 'all', clusterId: 'all' });
                  setOpenMenu(null);
                }}
                className={`flex w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                  region.blockId === 'all'
                    ? 'bg-[#111827] font-medium text-white'
                    : 'text-[#374151] hover:bg-[#F7F8FA]'
                }`}
              >
                All Mandals
              </button>
              {blocks.map((blk) => (
                <button
                  key={blk.id}
                  onClick={() => {
                    onChangeRegion({
                      divisionId: blk.divisionId,
                      districtId: blk.districtId,
                      blockId: blk.id,
                      clusterId: 'all',
                    });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                    region.blockId === blk.id
                      ? 'bg-[#111827] font-medium text-white'
                      : 'text-[#374151] hover:bg-[#F7F8FA]'
                  }`}
                >
                  {blk.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cluster */}
        <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#9CA3AF] lg:block" />
        <div className="relative">
          <button
            onClick={() => toggleMenu('cluster')}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
              region.clusterId !== 'all'
                ? 'bg-[#FFF3EB] text-[#EA580C]'
                : 'text-[#111827] hover:bg-[#F7F8FA]'
            }`}
          >
            <span className="max-w-[140px] truncate">{names.clusterName}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
          {openMenu === 'cluster' && (
            <div className="animate-fade-in absolute left-0 top-full mt-1.5 max-h-64 w-56 overflow-y-auto rounded-xl border border-[#EAECEF] bg-white p-1.5 shadow-lg">
              <button
                onClick={() => {
                  onChangeRegion({ ...region, clusterId: 'all' });
                  setOpenMenu(null);
                }}
                className={`flex w-full rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                  region.clusterId === 'all'
                    ? 'bg-[#111827] font-medium text-white'
                    : 'text-[#374151] hover:bg-[#F7F8FA]'
                }`}
              >
                All Clusters
              </button>
              {clusters.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => {
                    onChangeRegion({
                      divisionId: cls.divisionId,
                      districtId: cls.districtId,
                      blockId: cls.blockId,
                      clusterId: cls.id,
                    });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[12.5px] ${
                    region.clusterId === cls.id
                      ? 'bg-[#111827] font-medium text-white'
                      : 'text-[#374151] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <span>{cls.name}</span>
                  <span className="tabular-nums text-[10px] opacity-60">{cls.code}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        </>}
      </div>

      {/* Right actions: Notification bell + Role Switcher Avatar */}
      <div className="flex shrink-0 items-center gap-2.5">
        {role !== 'Teacher' && <>
        <div className="relative">
          <button
            onClick={() => toggleMenu('notifications')}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#EAECEF] bg-white text-[#374151] transition hover:bg-[#F7F8FA]"
            aria-label="High-risk cluster alerts"
          >
            <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} />
            {highRiskClusters.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#EF4444] ring-2 ring-white" />
            )}
          </button>

          {openMenu === 'notifications' && (
            <div className="animate-fade-in absolute right-0 top-full mt-2 w-80 rounded-2xl border border-[#EAECEF] bg-white p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[13px] font-semibold text-[#111827]">
                  High-Risk Cluster Alerts
                </span>
                <span className="tabular-nums rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#EF4444]">
                  {highRiskClusters.length} Active
                </span>
              </div>
              <div className="max-h-64 space-y-1.5 overflow-y-auto">
                {highRiskClusters.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onChangeRegion({
                        divisionId: item.divisionId,
                        districtId: item.districtId,
                        blockId: item.blockId,
                        clusterId: item.id,
                      });
                      onNavigateTab('watchlist');
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-transparent p-2 text-left transition hover:border-[#EAECEF] hover:bg-[#F7F8FA]"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#EF4444]">
                      <AlertCircle className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] font-semibold text-[#111827]">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        {item.blockName} · Average{' '}
                        <span className="tabular-nums font-medium text-[#111827]">
                          {item.masteryRate}%
                        </span>
                      </div>
                      {item.genderGap > 10 && (
                        <div className="mt-1 inline-flex items-center rounded-full bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                          Gender gap {item.genderGap} pts
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        </>}
        {/* Role switcher avatar */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('role')}
            className="flex items-center gap-2 rounded-full border border-[#EAECEF] bg-white py-1 pl-1 pr-3 transition hover:bg-[#F7F8FA]"
          >
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${currentRoleMeta.color}`}
            >
              {currentRoleMeta.initials}
            </div>
            <div className="hidden text-left sm:block">
              <div className="text-[12px] font-semibold leading-tight text-[#111827]">
                {role}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
          </button>

          {openMenu === 'role' && (
            <div className="animate-fade-in absolute right-0 top-full mt-2 w-60 rounded-2xl border border-[#EAECEF] bg-white p-1.5 shadow-xl">
              <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Switch demo role
              </div>
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = opt.role === role;
                return (
                  <button
                    key={opt.role}
                    onClick={() => {
                      onChangeRole(opt.role);
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      active ? 'bg-[#F7F8FA] text-[#111827]' : 'text-[#374151] hover:bg-[#F7F8FA]'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${opt.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold leading-tight">{opt.role}</div>
                      <div className="text-[11px] text-[#6B7280]">{opt.desc}</div>
                    </div>
                    {active && <div className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
