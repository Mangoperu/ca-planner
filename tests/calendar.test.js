import { describe, it, expect } from 'vitest';
import { freshState } from '../src/lib/planner.js';
import { CALENDAR, CH } from '../src/data/calendar.js';
import { SYLLABUS } from '../src/data/syllabus.js';
import { tasksOn, leftOver, paperProgress, tickTask, untickTask, calendarVerdict, allTasks, chapterNames } from '../src/lib/calendar.js';

const names = new Set(Object.values(SYLLABUS).flat().map(([n]) => n));

describe('her calendar', () => {
  it('only names chapters that exist in the syllabus', () => {
    for (const keys of Object.values(CALENDAR).flatMap((d) => d.map(([, , k]) => k))) {
      for (const k of keys) expect(CH[k], k).toBeDefined();
      for (const n of chapterNames(keys)) expect(names.has(n), n).toBe(true);
    }
  });
  it('shows her four subjects on 10 Dec and nothing before', () => {
    const S = freshState();
    expect(tasksOn(S, '2026-12-10').map((x) => x.p)).toEqual([1, 2, 3, 4]);
    expect(tasksOn(S, '2026-12-09')).toHaveLength(0);
  });
  it('makes 14 and 15 Dec Accounts only', () => {
    const S = freshState();
    for (const d of ['2026-12-14', '2026-12-15']) {
      const ts = tasksOn(S, d);
      expect(ts.length).toBeGreaterThan(0);
      expect(ts.every((x) => x.p === 1)).toBe(true);
    }
  });
  it('hides entries for skipped chapters, and shows them when added back', () => {
    const S = freshState();
    const labels = () => tasksOn(S, '2026-12-13').map((x) => x.label);
    expect(labels()).not.toContain('Indian Regulatory Framework');
    expect(labels()).toContain('Writing practice');
    delete S.ch.find((c) => c.n === 'Indian Regulatory Framework').skip;
    expect(labels()).toContain('Indian Regulatory Framework');
    expect(tasksOn(freshState(), '2026-12-16').some((x) => x.p === 4)).toBe(false); // Eco chapter 1
  });
  it('ticks, unticks and counts what is left from earlier days', () => {
    const S = freshState();
    const [first] = tasksOn(S, '2026-12-10');
    expect(leftOver(S, '2026-12-11')).toHaveLength(4);
    expect(calendarVerdict(S, '2026-12-11').level).toBe('behind');
    tickTask(S, first.id, '2026-12-10');
    expect(leftOver(S, '2026-12-11')).toHaveLength(3);
    expect(paperProgress(S, 1).done).toBe(1);
    for (const x of tasksOn(S, '2026-12-10')) tickTask(S, x.id, '2026-12-10');
    expect(calendarVerdict(S, '2026-12-11').level).toBe('ok');
    untickTask(S, first.id);
    expect(allTasks(S).filter((x) => x.done)).toHaveLength(3);
  });
});

describe('editing her calendar', () => {
  it('adds, renames, moves and removes tasks, and keeps ticks on untouched ones', async () => {
    const { addTask, updateTask, removeTask } = await import('../src/lib/calendar.js');
    const S = freshState();
    const [first, second] = tasksOn(S, '2026-12-10');
    tickTask(S, first.id, '2026-12-10');
    const id = addTask(S, '2027-01-01', 1, '  Revise company accounts  ');
    expect(tasksOn(S, '2027-01-01')).toMatchObject([{ id, p: 1, label: 'Revise company accounts', done: false }]);
    expect(addTask(S, '2027-01-01', 1, '   ')).toBeNull();
    updateTask(S, '2026-12-10', second.id, { label: 'LLP Act + writing', p: 2 });
    expect(tasksOn(S, '2026-12-10')[1].label).toBe('LLP Act + writing');
    expect(tasksOn(S, '2026-12-10')[0].done).toBe(true); // tick survived the edit
    tickTask(S, id, '2027-01-01');
    removeTask(S, '2027-01-01', id);
    expect(tasksOn(S, '2027-01-01')).toHaveLength(0);
    expect(S.cal[id]).toBeUndefined();
  });
  it('leaves the built-in calendar alone until she edits', () => {
    const S = freshState();
    expect(S.plan).toBeUndefined();
    expect(tasksOn(S, '2026-12-10')).toHaveLength(4);
  });
});
