// Local-first storage for her planner, with optional Supabase sync.
// Every change is saved to localStorage at once; when she is signed in it is
// also pushed to the `planners` table (debounced, one write at a time).
// On sign-in, or when the tab comes back into view, the newer copy wins,
// except on a device that has never synced with this account: there the
// server copy always wins, so a fresh phone can't wipe her real progress.
import { supabase } from './supabase.js';
import { freshState, isValidState } from './planner.js';

const KEY = 'caPlanner.v1';
const SYNCED_KEY = 'caPlanner.syncedWith'; // user id this device's copy last synced with

function readLocal() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    return isValidState(o) ? o : null;
  } catch {
    return null;
  }
}
function syncedWith() {
  try {
    return localStorage.getItem(SYNCED_KEY);
  } catch {
    return null;
  }
}
function markSynced(id) {
  try {
    localStorage.setItem(SYNCED_KEY, id);
  } catch {
    /* ignore */
  }
}
function writeLocal(S) {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {
    /* private mode or full storage: keep going in memory */
  }
}

export function createStore({ onRemoteChange, onStatus, onUser }) {
  let S = readLocal() || freshState();
  let user = null;
  let timer = 0;
  let writing = false;
  let again = false;

  const status = (text, level = '') => onStatus && onStatus(text, level);

  async function push() {
    if (!supabase || !user) return;
    if (syncedWith() !== user.id) return; // pull() decides first on a never-synced device
    if (writing) {
      again = true;
      return;
    }
    writing = true;
    const { error } = await supabase.from('planners').upsert({
      owner: user.id,
      owner_email: user.email,
      state: S,
      updated_at: new Date().toISOString(),
    });
    writing = false;
    if (error) status(`Couldn’t sync: ${error.message}. Saved on this device.`, 'err');
    else status(`Synced to ${user.email}.`);
    if (again) {
      again = false;
      push();
    }
  }

  async function pull() {
    if (!supabase || !user) return;
    const { data, error } = await supabase.from('planners').select('state').eq('owner', user.id).maybeSingle();
    if (error) {
      status(`Couldn’t reach the server: ${error.message}. Saved on this device.`, 'err');
      return;
    }
    const remote = data && data.state;
    const firstSync = syncedWith() !== user.id;
    if (isValidState(remote) && (firstSync || (remote.t || 0) > (S.t || 0))) {
      S = remote;
      writeLocal(S);
      markSynced(user.id);
      onRemoteChange && onRemoteChange();
      status(`Synced to ${user.email}.`);
    } else if (!isValidState(remote) || (S.t || 0) > (remote.t || 0)) {
      markSynced(user.id); // nothing on the server yet (or this copy is newer): upload it
      await push();
    } else {
      status(`Synced to ${user.email}.`);
    }
  }

  async function init() {
    if (!supabase) {
      status('Saved on this device. Sync is off because the site has no Supabase settings.');
      return;
    }
    const { data } = await supabase.auth.getSession();
    user = data.session ? data.session.user : null;
    onUser && onUser(user);
    if (user) await pull();
    else status('Saved on this device. Sign in to sync across devices and share progress.');
    supabase.auth.onAuthStateChange((event, session) => {
      const next = session ? session.user : null;
      const changed = (next && next.id) !== (user && user.id);
      user = next;
      if (changed) {
        onUser && onUser(user);
        if (user) pull();
        else status('Signed out. Saved on this device.');
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pull();
    });
  }

  return {
    get state() {
      return S;
    },
    get user() {
      return user;
    },
    save() {
      S.t = Date.now();
      writeLocal(S);
      clearTimeout(timer);
      timer = setTimeout(push, 1200);
    },
    replace(next) {
      if (!isValidState(next)) return false;
      S = next;
      this.save();
      return true;
    },
    init,
    signOut: () => supabase && supabase.auth.signOut(),

    // Who can see her progress
    async listViewers() {
      if (!supabase || !user) return [];
      const { data, error } = await supabase.from('planner_viewers').select('viewer_email').eq('owner', user.id).order('created_at');
      if (error) throw error;
      return data.map((r) => r.viewer_email);
    },
    async addViewer(email) {
      clearTimeout(timer);
      await pull(); // the planner row must exist before a viewer can point at it
      await push();
      const { error } = await supabase.from('planner_viewers').insert({ owner: user.id, viewer_email: email.trim().toLowerCase() });
      if (error && error.code !== '23505') throw error; // 23505: already shared
    },
    async removeViewer(email) {
      const { error } = await supabase.from('planner_viewers').delete().eq('owner', user.id).eq('viewer_email', email);
      if (error) throw error;
    },
  };
}
