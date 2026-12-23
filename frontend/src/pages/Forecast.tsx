import { useState } from 'react';
import { Download, Upload, TrendingUp } from 'lucide-react';
import { workspace } from '../data/education';
import type { GenderFilter, GradeFilter } from '../types/education';

type Result = {
  id:number; cluster:string; grade:string; gender:string; skill:string;
  rank:number; risk:number; reference:number; warning:boolean;
  drivers:{name:string;impact:number;value:number}[];
  students:{id:string; score:number|null}[]; activity:string; followUp:string;
  plan:null | {First_check:string; Activity:string; Next_lesson:string};
};
type Scope = {grade:GradeFilter; gender:GenderFilter};
const button = 'inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold hover:bg-gray-100 disabled:opacity-50';
const primary = button+' bg-[#111827] text-white hover:bg-gray-700!';
const pct = (n:number) => n.toFixed(2)+'%';
const signed = (n:number) => (n>0?'+':'')+n.toFixed(2);

async function predict(file: File|null):Promise<Result[]> {
  const query = new URLSearchParams({role:workspace.role,assignment:workspace.assignment});
  const response = await fetch('/api/forecast?'+query,{
    method:'POST',body:file,headers:file?{'Content-Type':'text/csv'}:{}
  });
  if (!response.ok) {
    const error = await response.json().catch(()=>({}));
    throw new Error(typeof error.detail==='string'?error.detail:'Forecast unavailable. Check the local API.');
  }
  return response.json();
}

export function Forecast({grade,gender}:Scope) {
  const [file,setFile]=useState<File|null>(null);
  const [results,setResults]=useState<Result[]>([]);
  const [selected,select]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [warningsOnly,setWarningsOnly]=useState(false);
  const scope=results.filter(r=>(gender==='All'||r.gender===gender)
    && (grade==='All'||r.grade===grade));
  const warnings=scope.filter(r=>r.warning);
  const visible=warningsOnly?warnings:scope;
  const current=visible.find(r=>r.id===selected)??visible[0];

  function choose(next:File|null) {
    setResults([]);select(0);setWarningsOnly(false);setError('');setFile(null);
    if (next && (!next.name.toLowerCase().endsWith('.csv') || !next.size || next.size>12*1024*1024)) {
      setError('Select a non-empty CSV up to 12 MB. No file was loaded.');
    } else setFile(next);
  }
  async function run() {
    setBusy(true);setError('');setResults([]);select(0);setWarningsOnly(false);
    try {setResults(await predict(file))}
    catch(e) {setError((e as Error).message)}
    finally {setBusy(false)}
  }
  return <div className="space-y-4 text-sm">
    <section className="bento-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-lg font-bold">Predict 2026</h2>
          <p className="mt-1 text-gray-600">Estimate the chance that next year’s group average will fall below 55%.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a className={button} href={'/api/forecast/template?'+new URLSearchParams({role:workspace.role,assignment:workspace.assignment})} download><Download size={15}/>Sample CSV</a>
          <label className={button+' relative cursor-pointer focus-within:ring-2'}><Upload size={15}/>Upload CSV
            <input aria-label="Upload CSV" className="absolute inset-0 w-full cursor-pointer opacity-0" type="file" accept=".csv"
              disabled={busy} onChange={e=>{choose(e.target.files?.[0]??null);e.target.value=''}}/>
          </label>
          <button className={primary} disabled={busy} onClick={run}><TrendingUp size={15}/>{busy?'Calculating…':'Predict 2026'}</button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-3 text-xs">
        <b className="break-all">{file?file.name:'Built-in 2025 records'}</b>
        <span>+ saved 2024 averages · Logistic regression · {results.length?'Forecast ready':'Ready to calculate'}</span>
        {file && <button disabled={busy} className="underline" onClick={()=>choose(null)}>Use built-in data</button>}
      </div>
      <details className="mt-3 text-xs text-gray-600"><summary className="cursor-pointer font-medium">Upload help · {workspace.assignment} · Full project CSV or school sample</summary>
        <p className="mt-2">Upload the full synthetic project CSV or the sample for {workspace.assignment}. Only this school’s 288 rows from 2025 are used. Keep IDs unchanged. Other schools retain their saved scores. Blank scores stay missing. Each group needs at least ten scores. Uploads stay in memory and never change the saved data.</p>
      </details>
      {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
    </section>
    {!results.length && <section className="bento-card p-6">
      <h3 className="mb-2 font-semibold">Student suggestions</h3>
      <p className="text-gray-600">Run the forecast and choose a group. Select a student to see a practice activity based on their 2025 score.</p>
      <p className="mt-2 text-xs text-gray-500">The 95 highest risks across all 576 groups get warnings. Filters only change which results you see.</p>
    </section>}
    {!!results.length && <section className="bento-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold" aria-live="polite">{scope.length} groups · {warnings.length} warnings in this selection</h2>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={warningsOnly} onChange={e=>setWarningsOnly(e.target.checked)}/>Warnings only</label>
      </div>
      <p className="my-2 text-xs text-gray-500">Ranked across 576 groups before filtering. The top 95 get warnings. Risk is a probability, not a predicted mark.</p>
      <select aria-label="Forecast group" className="w-full rounded-xl border border-gray-200 p-3" value={current?.id??''} onChange={e=>select(Number(e.target.value))}>
        {!visible.length && <option value="">No warnings here. Turn off Warnings only to view every group.</option>}
        {visible.map(r=><option key={r.id} value={r.id}>#{r.rank} · {r.cluster} · {r.grade} {r.gender} · {r.skill} · {pct(r.risk)}</option>)}
      </select>
    </section>}
    {current && <StudentSupport key={current.id} shown={current}/>}
  </div>;
}

function StudentSupport({shown}:{shown:Result}) {
  const [selected,setSelected] = useState('');
  const student = shown.students.find(s=>s.id===selected) ?? shown.students[0];
  if (!student) return <p>No student records available for this school.</p>;
  const score = student.score;
  const missing = score === null;
  const practice = !missing && score < 55;
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <section className="bento-card p-5">
      <h2 className="font-bold">Student suggestions</h2>
      <p className="mt-1 text-xs text-gray-500">{workspace.assignment} / {shown.grade} / {shown.skill} / 2025 records</p>
      <label className="mt-4 block text-xs font-semibold">Choose a student
        <select value={student.id} onChange={e=>setSelected(e.target.value)}
          className="mt-2 block w-full rounded-xl border border-gray-200 p-3 text-sm">
          {shown.students.map(s=><option key={s.id} value={s.id}>{s.id} / {s.score===null?'No score':pct(s.score)}</option>)}
        </select>
      </label>
      <div aria-live="polite" className="mt-4 rounded-xl bg-violet-50 p-4 leading-relaxed">
        <h3 className="font-bold text-violet-900">{missing?'Check the skill first':practice?'Practise together':'Try an independent task'}</h3>
        <p className="mt-2">{missing?'No score was recorded. Ask the student to try this task before deciding on extra practice.':
          practice?'The score was below the experimental 55% cutoff. Work through one example together, then let the student try.':
          'The score was at least 55%. Ask the student to work independently and explain each step.'}</p>
        <h4 className="mt-4 font-semibold">Activity</h4>
        <p>{shown.activity}</p>
        <h4 className="mt-4 font-semibold">Next lesson</h4>
        <p>{shown.followUp}</p>
        <p className="mt-2">If the student gets stuck, revisit that step together. Otherwise, try a harder example.</p>
      </div>
      <p className="mt-3 text-xs text-gray-500">These suggestions use the selected student's recorded score. The 2026 forecast applies to the next class in this grade.</p>
    </section>
    <section className="bento-card p-5">
      <h2 className="font-bold">2026 group risk / {pct(shown.risk)}</h2>
      <p className="my-2 text-xs">{shown.cluster} / {shown.grade} {shown.gender} / {shown.skill} / #{shown.rank} / {shown.warning?'Warning':'No warning'}</p>
      <h3 className="font-semibold">SHAP explanation</h3>
      <p className="mb-3 mt-1 text-xs text-gray-500">Starting risk {pct(shown.reference)}. Each input moves the estimate by the points shown.</p>
      {[...shown.drivers].sort((a,b)=>Math.abs(b.impact)-Math.abs(a.impact)).map(d=>
        <div key={d.name} className="mb-2 text-xs">
          <div className="flex justify-between gap-2"><span>{d.name} · {Number(d.value.toFixed(2))}{['2025 average','2024 average','Attendance','Share below 55%'].includes(d.name)?'%':''}</span>
            <b className={d.impact>0?'text-orange-700':'text-emerald-700'}>{signed(d.impact)} pts</b></div>
          <div className="mt-1 h-1 rounded-full bg-gray-100"><div className={'h-full rounded-full '+(d.impact>0?'bg-orange-400':'bg-emerald-500')} style={{width:Math.min(100,Math.abs(d.impact))+'%'}}/></div>
        </div>)}
      {shown.plan && <p className="mt-4 rounded-xl bg-gray-50 p-4 text-xs"><b>Group review</b> / {shown.plan.First_check}</p>}
    </section>
  </div>;
}

