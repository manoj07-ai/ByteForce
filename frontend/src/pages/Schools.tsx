import { Forecast } from './Forecast';
import { Fragment, useState } from 'react';
import { ChevronDown, GraduationCap } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { HeaderFilterBar } from '../components/HeaderFilterBar';
import { workspace, switchWorkspace } from '../data/education';
import type { ClusterNode, GenderFilter, GradeFilter, YearFilter, TabId } from '../types/education';

type Filters = { year: YearFilter; grade: GradeFilter; gender: GenderFilter };
type Cohort = { year: string; grade: string; gender: string };

function matches(row: Cohort, { year, grade, gender }: Filters) {
  return (year === 'all' || row.year === year) &&
    (grade === 'All' || row.grade === grade) &&
    (gender === 'All' || row.gender === gender);
}

function percent(value: number | null) {
  return value === null ? '—' : value.toFixed(1) + '%';
}

function mean(scores: Record<string, number | null>) {
  const valid = Object.values(scores).filter((v): v is number => v !== null);
  return valid.length ? valid.reduce((a,b) => a+b,0) / valid.length : null;
}

export function SchoolList({ clusters, ...filters }: Filters & { clusters: ClusterNode[] }) {
  const schools = clusters.flatMap(cluster => cluster.schools.map(id => ({id, cluster})));
  return <section className="bento-card mb-5 p-5">
    <h2 className="font-bold">Schools ({schools.length})</h2>
    <p className="mb-3 text-xs text-gray-500">Select a school to compare grades. Averages use recorded scores only.</p>
    <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {schools.map(({id,cluster}) => {
        const rows = workspace.schools![id].filter(row => matches(row,filters));
        const stats = (group:typeof rows) => {
          const count = group.reduce((n,r) => n+r.observed,0);
          return { pupils:group.reduce((n,r) => n+r.students,0),
            score:percent(count ? group.reduce((n,r) => n+r.total,0)/count : null) };
        };
        const {pupils,score} = stats(rows);
        return <details key={id} className="rounded-xl border border-gray-200 p-3 text-sm">
          <summary className="cursor-pointer list-none">
            <span className="flex items-center gap-2 font-semibold">
              <GraduationCap size={16} className="text-orange-500"/>{id}
              <span className="ml-auto">{score}</span><ChevronDown size={15}/>
            </span>
            <span className="mt-1 block text-xs text-gray-500">{cluster.districtId} · {cluster.name}</span>
            <span className="text-xs">{pupils} {filters.year === 'all' ? 'student-years' : 'students'}</span>
          </summary>
          {[...new Set(rows.map(r => r.grade))].sort().map(grade => {
            const group = stats(rows.filter(row => row.grade === grade));
            return <div key={grade} className="mt-2 flex justify-between border-t border-gray-100 pt-2 text-xs">
              <span>{grade} ({group.pupils})</span><strong>{group.score}</strong>
            </div>;
          })}
        </details>;
      })}
    </div>
  </section>;
}

export function TeacherView() {
  const rows = workspace.students!;
  const [tab,setTab] = useState<TabId>(window.location.hash === '#forecast' ? 'forecast' : 'overview');
  const [year,setYear] = useState<YearFilter>('2025');
  const [grade,setGrade] = useState<GradeFilter>('All');
  const [gender,setGender] = useState<GenderFilter>('All');
  const [search,setSearch] = useState('');
  const [open,setOpen] = useState('');
  const roster = new Map<string,typeof rows[number]>();
  for (const row of rows) {
    if (matches(row,{year,grade,gender}) && row.id.toLowerCase().includes(search.trim().toLowerCase())) {
      const previous = roster.get(row.id);
      if (!previous || row.year > previous.year) roster.set(row.id,row);
    }
  }
  return <div className="min-h-screen bg-[#F7F8FA]">
    <TopBar region={{divisionId:'all',districtId:'all',blockId:'all',clusterId:'all'}}
      role="Teacher" onChangeRole={switchWorkspace} highRiskClusters={[]}
      onChangeRegion={() => {}} onNavigateTab={() => {}}/>
    <main className="mx-auto max-w-6xl px-4 py-6">
      <HeaderFilterBar teacher title={tab==='forecast' ? '2026 forecast / '+workspace.assignment : 'Student progress · '+workspace.assignment}
        subtitle={tab==='forecast' ? workspace.location+' / Synthetic cluster estimates for both schools. Actual 2026 scores are unknown.' : workspace.location+' · Synthetic student records · Observed scores only'}
        activeTab={tab} onChangeTab={setTab} year={year} grade={grade} gender={gender}
        onChangeYear={setYear} onChangeGrade={setGrade} onChangeGender={setGender}
        hasActiveFilters={year!=='2025'||grade!=='All'||gender!=='All'||!!search}
        onResetFilters={() => {setYear('2025');setGrade('All');setGender('All');setOpen('');setSearch('')}}/>
      <div hidden={tab!=='forecast'}><Forecast grade={grade} gender={gender}/></div>
      <section hidden={tab==='forecast'} className="bento-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-bold">{roster.size} students</h2>
            <p className="text-xs text-gray-500">Open a student ID for all recorded years. A dash means no record.
              {year==='all' && ' Each row shows the latest matching year.'}</p></div>
          <input aria-label="Search student ID" placeholder="Search student ID" value={search}
            onChange={e => setSearch(e.target.value)} className="rounded-full border border-gray-200 px-4 py-2 text-sm"/>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead className="bg-gray-50 text-xs text-gray-500"><tr>
              {['Student ID','Year','Grade','Attendance','Scores recorded','Mean score'].map(h => <th className="p-3" key={h}>{h}</th>)}
            </tr></thead>
            <tbody>{[...roster.values()].map(row => {
              const history = rows.filter(r => r.id===row.id).sort((a,b)=>a.year.localeCompare(b.year));
              return <Fragment key={row.id}>
                <tr className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3"><button aria-expanded={open===row.id} className="flex items-center gap-2 font-semibold text-violet-700"
                    onClick={()=>setOpen(open===row.id?'':row.id)}>{row.id}<ChevronDown size={14}/></button></td>
                  <td className="p-3">{row.year}</td><td className="p-3">{row.grade}</td>
                  <td className="p-3">{percent(row.attendance)}</td>
                  <td className="p-3">{Object.values(row.scores).filter(v=>v!==null).length} / {Object.keys(row.scores).length}</td>
                  <td className="p-3 font-semibold">{percent(mean(row.scores))}</td>
                </tr>
                {open===row.id && <tr><td colSpan={6} className="bg-violet-50 p-4">
                  <table className="w-full text-xs"><thead><tr><th className="p-2">Student history</th>
                    {history.map(r=><th className="p-2" key={r.year}>{r.year} · {r.grade}</th>)}</tr></thead>
                    <tbody>{['Attendance','Mean score',...Object.keys(row.scores)].map(skill=>
                      <tr key={skill} className="border-t border-violet-100"><th className="p-2 font-medium">{skill}</th>
                        {history.map(r=><td className="p-2" key={r.year}>{percent(skill==='Attendance'?r.attendance:
                          skill==='Mean score'?mean(r.scores):r.scores[skill])}</td>)}</tr>)}</tbody>
                  </table>
                </td></tr>}
              </Fragment>;
            })}</tbody>
          </table>
          {!roster.size && <p className="p-5 text-sm">No students match these filters.</p>}
        </div>
      </section>
    </main>
  </div>;
}
