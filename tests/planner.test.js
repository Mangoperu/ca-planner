import { describe, it, expect } from 'vitest';
import {
  freshState, stepsDone, dayInfo, budgetFor, planDay, todayItems, simulate,
  paperPercent, streak, mockResult, tick, untick, paceVerdict,
} from '../src/lib/planner.js';
import { daysBetween } from '../src/lib/dates.js';

const START = '2026-12-10';

describe('calendar', () => {
  it('knows exam, focus and mock days', () => {
    expect(dayInfo('2027-01-03').type).toBe('exam');
    expect(dayInfo('2027-01-04')).toMatchObject({ type: 'focus', p: 2 });
    expect(dayInfo('2026-12-14').type).toBe('mock');
    expect(dayInfo('2026-12-10').type).toBe('study');
    expect(dayInfo('2027-01-10').type).toBe('over');
    expect(dayInfo('2026-12-09').type).toBe('before');
  });
  it('gives no hours on exam days and fewer on mock days', () => {
    const S = freshState();
    expect(budgetFor(S, '2027-01-05')).toBe(0);
    expect(budgetFor(S, '2026-12-14')).toBeLessThan(S.hours);
    expect(budgetFor(S, '2026-12-08')).toBe(0); // before the plan starts
  });
});

describe('daily plan', () => {
  it('fills the day close to the hour budget', () => {
    const S = freshState();
    const plan = planDay(S.ch, START, 8);
    const hours = plan.reduce((a, x) => a + x.h, 0);
    expect(hours).toBeGreaterThan(7);
    expect(hours).toBeLessThanOrEqual(8.5);
  });
  it('only plans the focus paper the day before it', () => {
    const S = freshState();
    const plan = planDay(S.ch, '2027-01-06', 8);
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.every((x) => x.c.p === 3)).toBe(true);
  });
  it('waits at least 3 days between first and second revision', () => {
    const S = freshState();
    const c = S.ch[0];
    c.r[0] = START;
    const tomorrow = planDay(S.ch, '2026-12-11', 40).find((x) => x.c.id === c.id);
    expect(tomorrow).toBeUndefined();
  });
  it('shows ticked items and shrinks the remaining plan', () => {
    const S = freshState();
    const first = todayItems(S, START)[0];
    tick(S, first.c.id, first.k, START);
    const items = todayItems(S, START);
    expect(items[0].done).toBe(true);
    expect(stepsDone(S.ch.find((c) => c.id === first.c.id))).toBe(1);
    untick(S, first.c.id, first.k, START);
    expect(todayItems(S, START)[0].done).toBeUndefined();
  });
  it('does not plan a chapter again on the day it was ticked (final skim)', () => {
    const S = freshState();
    for (const c of S.ch) c.r = ['2026-12-10', '2026-12-15', '2026-12-28'];
    const d = '2027-01-02'; // focus day for Paper 1
    const first = todayItems(S, d)[0];
    expect(first.k).toBe(3);
    tick(S, first.c.id, first.k, d);
    const same = todayItems(S, d).filter((x) => x.c.id === first.c.id);
    expect(same).toHaveLength(1);
    expect(same[0].done).toBe(true);
  });
});

describe('forecast', () => {
  it('gets every chapter two revisions at 8 hours a day from 10 Dec', () => {
    const S = freshState();
    const sim = simulate(S, START);
    expect(sim.neverRevised).toBe(0);
    expect(sim.left).toBe(0);
    expect(daysBetween(sim.firstPassDone, '2027-01-03')).toBeGreaterThan(7);
  });
  it('plans only two revisions, and nothing before 10 Dec', () => {
    const S = freshState();
    const { days } = simulate(S, '2026-12-07');
    for (const day of days) {
      for (const x of day.plan) expect(x.k === 0 || x.k === 1 || x.k === 3).toBe(true);
      if (day.d < START) expect(day.plan).toHaveLength(0);
    }
  });
  it('warns when hours are too low', () => {
    const S = freshState();
    S.hours = 4;
    expect(paceVerdict(S, START).level).toBe('behind');
  });
});

describe('scores and streaks', () => {
  it('applies the pass rule', () => {
    const S = freshState();
    S.mocks[0] = { 1: 55, 2: 38, 3: 60, 4: 70 };
    expect(mockResult(S, 0)).toMatchObject({ total: 223, bad: true });
    S.mocks[0][2] = 45;
    expect(mockResult(S, 0).text).toBe('Pass');
  });
  it('counts weighted progress and streaks', () => {
    const S = freshState();
    for (const c of S.ch.filter((c) => c.p === 4)) c.r = ['2026-12-01', '2026-12-04', '2026-12-06'];
    expect(paperPercent(S, 4)).toBe(100);
    S.log.push({ d: '2026-12-06', id: 'c1', k: 0 }, { d: '2026-12-07', id: 'c2', k: 0 });
    expect(streak(S, '2026-12-07')).toBe(2);
  });
});

describe('skipped chapters', () => {
  it('starts with her five skipped chapters and never plans them', () => {
    const S = freshState();
    const skipped = S.ch.filter((c) => c.skip).map((c) => c.n);
    expect(skipped).toHaveLength(5);
    expect(skipped).toContain('Financial Statements of Not-for-Profit Organisations');
    const sim = simulate(S, START);
    const planned = new Set(sim.days.flatMap((d) => d.plan.map((x) => x.n)));
    for (const n of skipped) expect(planned.has(n)).toBe(false);
  });
  it('leaves skipped chapters out of the percentage, and adding back puts them in', () => {
    const S = freshState();
    for (const c of S.ch) if (c.p === 4 && !c.skip) c.r = [START, START, START];
    expect(paperPercent(S, 4)).toBe(100);
    delete S.ch.find((c) => c.p === 4 && c.skip).skip;
    expect(paperPercent(S, 4)).toBeLessThan(100);
  });
});
