// The planning brain. Pure functions only: every function takes the state
// and the day it should reason about, so the same code runs in her planner,
// in your progress page, and in tests.
//
// State shape (v1):
// {
//   v: 1, hours: 8, name: '', t: <ms of last change>,
//   ch: [{ id, p, n, w, r: [date|null, date|null, date|null], c: -1|0|1|2, skip?: true }],
//   log: [{ d: 'YYYY-MM-DD', id, k }],   // k: 0..1 revisions (REVISIONS), 3 = final skim
//   (r keeps three slots so older saved planners still load; only REVISIONS are used)
//   mocks: { [rowIndex]: { [paper]: score } },
//   cal: { [calendarTaskId]: 'YYYY-MM-DD' },  // her own calendar ticks (lib/calendar.js)
//   plan?: { 'YYYY-MM-DD': [{ id, p, label, keys }] }  // her edited calendar
// }
import { EXAMS, EVENTS, FOCUS, LAST_DAY, START_DAY, REVISIONS, SYLLABUS, PASS_EACH, PASS_TOTAL } from '../data/syllabus.js';
import { addDays, daysBetween, fmtDay } from './dates.js';

export { REVISIONS };
export const STEP_NAMES = ['First revision', 'Second revision', 'Third revision', 'Final skim'];
const SKIM = 3;

const PAPER_EFFORT = { 1: 1.25, 2: 1, 3: 1.15, 4: 1 }; // practical papers take longer
const STEP_EFFORT = [1, 0.55, 0.3, 0.2]; // later passes are faster
const CONFIDENCE_BOOST = { '-1': 1.2, 0: 1.6, 1: 1, 2: 0.6 }; // unrated, weak, ok, strong
const STEP_PRIORITY = [1.3, 1, 0.8, 0.5];

export function freshState() {
  let id = 0;
  const ch = [];
  for (const p of [1, 2, 3, 4]) {
    for (const [n, w, skip] of SYLLABUS[p]) {
      ch.push({ id: `c${++id}`, p, n, w, r: [null, null, null], c: -1, ...(skip ? { skip: true } : {}) });
    }
  }
  return { v: 1, hours: 8, name: '', ch, mocks: {}, log: [], cal: {}, next: id, t: 0 };
}

/** Chapters in her plan (not skipped). */
export const active = (chapters) => chapters.filter((c) => !c.skip);

export const isValidState = (o) => !!o && Array.isArray(o.ch) && Array.isArray(o.log);

/** How many revisions are done (0..REVISIONS). */
export const stepsDone = (c) => {
  let k = 0;
  while (k < REVISIONS && c.r[k]) k++;
  return k;
};

/** Estimated hours for step k of chapter c. */
export const effort = (c, k) =>
  Math.round((0.9 + c.w * 0.11) * PAPER_EFFORT[c.p] * STEP_EFFORT[k] * 10) / 10;

export function dayInfo(d) {
  const e = EXAMS.find((x) => x.date === d);
  if (e) return { type: 'exam', p: e.p, label: `Exam day: Paper ${e.p}, ${e.name} (2 PM)` };
  if (d > LAST_DAY) return { type: 'over', label: 'All papers done' };
  if (d < START_DAY) {
    const label = `Your plan starts on ${fmtDay(START_DAY)}`;
    return { type: 'before', label: EVENTS[d] ? `${label}. Today: ${EVENTS[d]}` : label };
  }
  if (FOCUS[d]) {
    const p = FOCUS[d];
    return { type: 'focus', p, label: `Day before Paper ${p} (${EXAMS[p - 1].name})` };
  }
  if (EVENTS[d]) return { type: 'mock', label: EVENTS[d] };
  return { type: 'study', label: 'Revision day' };
}

export function budgetFor(S, d) {
  const i = dayInfo(d);
  if (i.type === 'exam' || i.type === 'over' || i.type === 'before') return 0;
  if (i.type === 'mock') return Math.max(2, Math.round(S.hours * 0.9) / 2);
  return S.hours;
}

function reasons(c, k, daysLeft, info) {
  const r = [];
  if (c.w >= 12) r.push(['High weight', true]);
  if (c.c === 0) r.push(['Marked weak', true]);
  if (info.type === 'focus') r.push([`Paper ${c.p} tomorrow`, true]);
  else if (daysLeft <= 6) r.push([`Paper in ${daysLeft} days`, true]);
  if (k === 0) r.push(['Not revised yet', false]);
  else if (k === SKIM) r.push(['Quick skim of notes', false]);
  else r.push([`Due for R${k + 1}`, false]);
  return r;
}

/** Every chapter step that could be studied on day d, best first. `skip`: chapter ids already done that day. */
export function candidates(chapters, d, skip = new Set()) {
  const info = dayInfo(d);
  const out = [];
  for (const c of chapters) {
    if (c.skip || skip.has(c.id)) continue; // skipped chapters, and one step per chapter per day
    let k = stepsDone(c);
    const daysLeft = daysBetween(d, EXAMS[c.p - 1].date);
    if (daysLeft <= 0) continue; // that paper is over
    if (info.type === 'focus' && c.p !== info.p) continue;
    if (k >= REVISIONS) {
      if (info.type !== 'focus') continue;
      k = SKIM; // all revisions done: the day before the paper is a quick skim
    }
    let due = true;
    if (info.type !== 'focus' && k === 1) due = daysBetween(c.r[0], d) >= 3; // space R2 out from R1
    if (!due) continue;
    const score =
      (c.w + (k === 0 ? 8 : 0)) * CONFIDENCE_BOOST[c.c] * STEP_PRIORITY[k] * (1 + 8 / (daysLeft + 2));
    out.push({ c, k, h: effort(c, k), score, why: reasons(c, k, daysLeft, info) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Fill a day's hour budget, keeping any single paper under ~55% except on focus days. */
export function planDay(chapters, d, budget, skip) {
  const info = dayInfo(d);
  if (budget <= 0.2) return [];
  const cand = candidates(chapters, d, skip);
  const pick = [];
  const perPaper = {};
  let used = 0;
  const cap = info.type === 'focus' ? Infinity : budget * 0.55;
  const take = (t) => {
    pick.push(t);
    used += t.h;
    perPaper[t.c.p] = (perPaper[t.c.p] || 0) + t.h;
  };
  for (const t of cand) {
    if (used >= budget - 0.25) break;
    if (used + t.h > budget + 0.5 && pick.length) continue;
    if ((perPaper[t.c.p] || 0) + t.h > cap && pick.length) continue;
    take(t);
  }
  for (const t of cand) {
    if (used >= budget - 0.25) break;
    if (pick.includes(t)) continue;
    if (used + t.h > budget + 0.5 && pick.length) continue;
    take(t);
  }
  return pick;
}

export const doneOn = (S, d) => S.log.filter((l) => l.d === d);
const doneIds = (S, d) => new Set(doneOn(S, d).map((l) => l.id));

export function hoursOn(S, d) {
  return doneOn(S, d).reduce((a, l) => {
    const c = S.ch.find((x) => x.id === l.id);
    return a + (c ? effort(c, l.k) : 0);
  }, 0);
}

/** Today's list: what she has ticked today, then what's still planned. */
export function todayItems(S, t) {
  const done = doneOn(S, t)
    .map((l) => {
      const c = S.ch.find((x) => x.id === l.id);
      return c ? { c, k: l.k, h: effort(c, l.k), done: true, why: [] } : null;
    })
    .filter(Boolean);
  const remaining = Math.max(0, budgetFor(S, t) - hoursOn(S, t));
  return [...done, ...planDay(S.ch, t, remaining, doneIds(S, t))];
}

/** Forecast every day from t to the last paper, assuming each day's plan is done. */
export function simulate(S, t) {
  const chapters = S.ch.map((c) => ({ ...c, r: c.r.slice() }));
  const days = [];
  const inPlan = active(chapters);
  let firstPassDone = inPlan.every((c) => c.r[0]) ? t : null;
  for (let d = t; d <= LAST_DAY; d = addDays(d, 1)) {
    let b = budgetFor(S, d);
    if (d === t) b = Math.max(0, b - hoursOn(S, t));
    const plan = planDay(chapters, d, b, d === t ? doneIds(S, t) : undefined);
    for (const x of plan) if (x.k < SKIM) x.c.r[x.k] = d;
    if (!firstPassDone && inPlan.every((c) => c.r[0])) firstPassDone = d;
    days.push({ d, info: dayInfo(d), plan: plan.map((x) => ({ n: x.c.n, p: x.c.p, k: x.k, h: x.h })) });
  }
  const left = inPlan.reduce((a, c) => a + (REVISIONS - stepsDone(c)), 0);
  const neverRevised = inPlan.filter((c) => !c.r[0]).length;
  return { days, left, neverRevised, firstPassDone };
}

/** One-line verdict on pace, shared by both pages. */
export function paceVerdict(S, t) {
  const info = dayInfo(t);
  if (info.type === 'over') return { level: 'done', title: 'All papers are done.', text: 'Results are expected around March.' };
  if (info.type === 'exam')
    return { level: 'exam', title: 'Exam day: no new chapters.', text: 'Glance at formulas and sections in the morning, eat well, reach the centre early.' };
  const sim = simulate(S, t);
  if (sim.neverRevised > 0)
    return {
      level: 'behind',
      title: `Behind: ${sim.neverRevised} chapter${sim.neverRevised > 1 ? 's' : ''} won’t get even one revision at ${S.hours} h a day.`,
      text: 'Add an hour a day, or skim the lower-weight ones.',
      sim,
    };
  if (sim.left > 0)
    return {
      level: 'close',
      title: `Close. First revision of everything done by ${fmtDay(sim.firstPassDone)}.`,
      text: `${sim.left} second revision${sim.left > 1 ? 's' : ''} won’t fit at ${S.hours} h a day, so some lower-weight chapters get one round instead of two.`,
      sim,
    };
  return {
    level: 'ok',
    title: 'On track. Every chapter gets two revisions before its paper.',
    text: `First revision of everything done by ${fmtDay(sim.firstPassDone)}.`,
    sim,
  };
}

/** Weighted % of the revisions done for one paper. */
export function paperPercent(S, p) {
  const cs = active(S.ch).filter((c) => c.p === p);
  const total = cs.reduce((a, c) => a + c.w, 0) || 1;
  return Math.round((cs.reduce((a, c) => a + (c.w * stepsDone(c)) / REVISIONS, 0) / total) * 100);
}

export function streak(S, t) {
  const days = new Set(S.log.map((l) => l.d));
  let d = days.has(t) ? t : addDays(t, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function mockResult(S, row) {
  const m = (S.mocks && S.mocks[row]) || {};
  const filled = [1, 2, 3, 4].filter((p) => m[p] !== undefined && m[p] !== '');
  const total = filled.reduce((a, p) => a + Number(m[p]), 0);
  if (filled.length < 4) return { total: filled.length ? total : '', text: filled.length ? 'In progress' : '', bad: false };
  const low = [1, 2, 3, 4].filter((p) => Number(m[p]) < PASS_EACH);
  if (low.length) return { total, text: `Below ${PASS_EACH} in P${low.join(', P')}`, bad: true };
  if (total < PASS_TOTAL) return { total, text: `Total under ${PASS_TOTAL}`, bad: true };
  return { total, text: 'Pass', bad: false };
}

/** Tick a step done on day t (also fills any earlier steps left blank). */
export function tick(S, id, k, t) {
  const c = S.ch.find((x) => x.id === id);
  if (!c) return;
  if (k < SKIM) for (let i = 0; i <= k; i++) if (!c.r[i]) c.r[i] = t;
  S.log.push({ d: t, id, k });
}

export function untick(S, id, k, t) {
  const c = S.ch.find((x) => x.id === id);
  if (!c) return;
  S.log = S.log.filter((l) => !(l.d === t && l.id === id && l.k === k));
  if (k < SKIM && c.r[k] === t) for (let i = k; i < 3; i++) c.r[i] = null;
}
