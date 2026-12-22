import type { DivisionNode, WatchlistEntry, UserRole } from '../types/education';

export const EDUCATION_HIERARCHY: DivisionNode[] = [];
export const WATCHLIST_ENTRIES: WatchlistEntry[] = [];

interface Cohort { year:string; grade:string; gender:string }
interface Student extends Cohort {
  id:string; attendance:number|null; scores:Record<string,number|null>
}
interface Summary extends Cohort { students:number; total:number; observed:number }
interface Workspace {
  role:UserRole; assignment:string; choices:string[]; location?:string;
  students?:Student[]; schools?:Record<string,Summary[]>;
  hierarchy:DivisionNode[]; entries:WatchlistEntry[]
}
export let workspace:Workspace;

export function switchWorkspace(role:UserRole, assignment='') {
  window.location.search = new URLSearchParams({role, assignment}).toString();
}

export async function loadEducation() {
  const response = await fetch('/api/dashboard'+window.location.search, {cache:'no-store'});
  if (!response.ok) throw new Error('Could not load group results');
  workspace = await response.json();
  const { hierarchy, entries } = workspace;
  EDUCATION_HIERARCHY.push(...hierarchy);
  WATCHLIST_ENTRIES.push(...entries);
}

export function allClusters() {
  return EDUCATION_HIERARCHY.flatMap(d => d.districts.flatMap(t => t.blocks.flatMap(b => b.clusters)));
}
