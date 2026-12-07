// Her own calendar as the plan. Pure functions of (state, day), like planner.js.
// The calendar lives in S.plan: { 'YYYY-MM-DD': [{ id, p, label, keys }] }, seeded
// from data/calendar.js and editable in the app. Planners saved before S.plan
// existed read the seed until she makes her first edit.
// Ticks live in S.cal: { [taskId]: 'YYYY-MM-DD' ticked on }.
import { CALENDAR, CH } from '../data/calendar.js';
import { START_DAY } from '../data/syllabus.js';
import { addDays, fmtDay } from './dates.js';
import { dayInfo } from './planner.js';

/** Her calendar as it came in her spreadsheet. Ids `${day}#${i}` match older ticks. */
export function seedPlan() {
  const plan = {};
  for (const [d, list] of Object.entries(CALENDAR)) {
    if (d >= START_DAY) plan[d] = list.map(([p, label, keys], i) => ({ id: `${d}#${i}`, p, label, keys }));
  }
  return plan;
}
const planOf = (S) => S.plan || seedPlan();
const ensurePlan = (S) => (S.plan = S.plan || seedPlan());
const days = (S) => Object.keys(planOf(S)).filter((d) => d >= START_DAY).sort();

/** Chapter names a list of keys points at. */
export const chapterNames = (keys) => keys.flatMap((k) => [].concat(CH[k]));

/** Hidden when every chapter it covers is skipped (or removed) in her chapter list. */
function hidden(S, names) {
  if (!names.length) return false;
  return names.every((n) => {
    const c = S.ch.find((x) => x.n === n);
    return !c || c.skip;
  });
}

/** Her tasks for day d, in her order (Accounts, Law, Maths, Eco). */
export function tasksOn(S, d) {
  const cal = S.cal || {};
  return (planOf(S)[d] || [])
    .map(({ id, p, label, keys = [] }) => ({ id, d, p, label, chapters: chapterNames(keys), done: !!cal[id] }))
    .filter((x) => d >= START_DAY && !hidden(S, x.chapters));
}

export const allTasks = (S) => days(S).flatMap((d) => tasksOn(S, d));

/** Tasks from days before t that she hasn't ticked. */
export const leftOver = (S, t) => days(S).filter((d) => d < t).flatMap((d) => tasksOn(S, d)).filter((x) => !x.done);

export function paperProgress(S, p) {
  const ts = allTasks(S).filter((x) => x.p === p);
  const done = ts.filter((x) => x.done).length;
  return { done, total: ts.length, pct: ts.length ? Math.round((done / ts.length) * 100) : 0 };
}

export function tickTask(S, id, t) {
  S.cal = S.cal || {};
  S.cal[id] = t;
}
export function untickTask(S, id) {
  if (S.cal) delete S.cal[id];
}

/** How many tasks she ticked on day d. */
export const tickedOn = (S, d) => Object.values(S.cal || {}).filter((x) => x === d).length;

/** Days in a row (ending today, or yesterday if nothing yet today) with at least one tick. */
export function calStreak(S, t) {
  const days = new Set([...Object.values(S.cal || {}), ...S.log.map((l) => l.d)]);
  let d = days.has(t) ? t : addDays(t, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** One-line status for both pages. */
export function calendarVerdict(S, t) {
  const info = dayInfo(t);
  if (info.type === 'over') return { level: 'done', title: 'All papers are done.', text: 'Results are expected around March.' };
  if (info.type === 'exam') return { level: 'exam', title: 'Exam day.', text: 'Glance at formulas and sections in the morning, eat well, reach the centre early.' };
  if (info.type === 'before') return { level: 'ok', title: `Your calendar starts on ${fmtDay(START_DAY)}.`, text: 'Nothing to do yet.' };
  const late = leftOver(S, t);
  if (late.length) {
    return {
      level: 'behind',
      title: `${late.length} task${late.length > 1 ? 's' : ''} left from earlier days.`,
      text: `The oldest is from ${fmtDay(late[0].d)}.`,
    };
  }
  return { level: 'ok', title: 'On track.', text: 'Everything in your calendar up to today is done.' };
}

// Editing her calendar
let seq = 0;
export function addTask(S, d, p, label) {
  const text = String(label).trim().slice(0, 80);
  if (!text) return null;
  const plan = ensurePlan(S);
  const id = `${d}#n${Date.now().toString(36)}${(seq++).toString(36)}`;
  (plan[d] = plan[d] || []).push({ id, p: Number(p), label: text, keys: [] });
  return id;
}
export function updateTask(S, d, id, changes) {
  const x = (ensurePlan(S)[d] || []).find((y) => y.id === id);
  if (!x) return;
  if (changes.p !== undefined) x.p = Number(changes.p);
  if (changes.label !== undefined) x.label = String(changes.label).slice(0, 80);
}
export function removeTask(S, d, id) {
  const plan = ensurePlan(S);
  plan[d] = (plan[d] || []).filter((y) => y.id !== id);
  if (!plan[d].length) delete plan[d];
  untickTask(S, id);
}
