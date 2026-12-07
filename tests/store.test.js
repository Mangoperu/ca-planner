// Sync logic against an in-memory stand-in for the Supabase client.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = { planners: [], planner_viewers: [] };
const USER = { id: 'u1', email: 'her@x.com' };

function table(name) {
  const filters = [];
  const q = {
    select() { return q; },
    eq(col, val) { filters.push([col, val]); return q; },
    order() { return q; },
    rows() { return db[name].filter((r) => filters.every(([c, v]) => r[c] === v)); },
    maybeSingle: async () => ({ data: q.rows()[0] || null, error: null }),
    then(res) { return Promise.resolve({ data: q.rows(), error: null }).then(res); },
    upsert: async (row) => {
      const i = db[name].findIndex((r) => r.owner === row.owner);
      if (i >= 0) db[name][i] = row; else db[name].push(row);
      return { error: null };
    },
    insert: async (row) => {
      if (!db.planners.some((p) => p.owner === row.owner)) return { error: { code: '23503', message: 'no planner row' } };
      db[name].push({ ...row, created_at: Date.now() });
      return { error: null };
    },
    delete() {
      return { eq: (c1, v1) => ({ eq: async (c2, v2) => { db[name] = db[name].filter((r) => !(r[c1] === v1 && r[c2] === v2)); return { error: null }; } }) };
    },
  };
  return q;
}

vi.mock('../src/lib/supabase.js', () => ({
  supabase: {
    from: (name) => table(name),
    auth: {
      getSession: async () => ({ data: { session: { user: USER } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {},
    },
  },
}));

// Node has no localStorage or document by default.
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };

const { createStore } = await import('../src/lib/store.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => {
  db.planners = [];
  db.planner_viewers = [];
  for (const k of Object.keys(mem)) delete mem[k];
});

describe('store sync', () => {
  it('pushes local progress after a change', async () => {
    const store = createStore({});
    await store.init();
    store.state.hours = 10;
    store.save();
    await wait(1400);
    expect(db.planners).toHaveLength(1);
    expect(db.planners[0].state.hours).toBe(10);
    expect(db.planners[0].owner_email).toBe('her@x.com');
  });

  it('a new device pulls the newer copy from the server', async () => {
    const remote = createStore({});
    await remote.init();
    remote.state.name = 'Riya';
    remote.save();
    await wait(1400);
    for (const k of Object.keys(mem)) delete mem[k]; // fresh phone, empty storage
    const onRemoteChange = vi.fn();
    const phone = createStore({ onRemoteChange });
    await phone.init();
    expect(phone.state.name).toBe('Riya');
    expect(onRemoteChange).toHaveBeenCalled();
  });

  it('a new device with offline ticks does not overwrite the server copy', async () => {
    const laptop = createStore({});
    await laptop.init();
    laptop.state.name = 'Riya';
    laptop.state.hours = 10;
    laptop.save();
    await wait(1400);
    for (const k of Object.keys(mem)) delete mem[k]; // fresh phone, empty storage
    // Before signing in: a local change makes the phone's copy "newer".
    const S = JSON.parse(JSON.stringify(db.planners[0].state));
    Object.assign(S, { name: '', hours: 8, t: Date.now() + 1000 });
    mem['caPlanner.v1'] = JSON.stringify(S);
    const phone = createStore({});
    await phone.init();
    expect(phone.state.name).toBe('Riya');
    expect(db.planners[0].state.hours).toBe(10);
  });

  it('can share with a viewer even before the first sync', async () => {
    const store = createStore({});
    await store.init();
    db.planners = []; // pretend the first push hasn't happened
    await store.addViewer('Him@X.com');
    expect(db.planners).toHaveLength(1);
    expect(await store.listViewers()).toEqual(['him@x.com']);
    await store.removeViewer('him@x.com');
    expect(await store.listViewers()).toEqual([]);
  });
});
