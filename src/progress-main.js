import './styles/base.css';
import './styles/progress.css';
import { EXAMS, MOCK_ROWS, PASS_EACH } from './data/syllabus.js';
import { today, addDays, daysBetween, fmtDay, fmtHours, parseDay } from './lib/dates.js';
import {
  STEP_NAMES, isValidState, stepsDone, budgetFor, hoursOn, todayItems, dayInfo,
  paceVerdict, paperPercent, streak, mockResult, active, REVISIONS,
} from './lib/planner.js';
import { supabase } from './lib/supabase.js';
import { renderAuthForm } from './lib/auth-ui.js';
import { $, esc, timeAgo } from './lib/ui.js';

const PICK_KEY = 'caTracker.pick';
let user = null;
let planners = [];
let current = null;
let channel = null;
let pollTimer = 0;

function show(id) {
  for (const s of ['gate', 'none', 'dash']) $(`#${s}`).hidden = s !== id;
}

function resetHeader() {
  $('#bigN').textContent = '–';
  $('#bigSub').textContent = 'revised so far';
  $('#title').textContent = 'Revision progress';
  $('#lead').textContent = 'Read-only view of a planner that has been shared with you.';
  $('#papers').innerHTML = '';
}

function renderHeader(S, row) {
  const t = today();
  const overall = Math.round(EXAMS.reduce((a, e) => a + paperPercent(S, e.p), 0) / EXAMS.length);
  $('#bigN').textContent = `${overall}%`;
  $('#bigSub').textContent = 'of all revisions done';
  const who = S.name || row.owner_email || 'Her';
  $('#title').textContent = `${who}’s revision progress`;
  const next = EXAMS.find((e) => e.date >= t);
  const nextText = next
    ? daysBetween(t, next.date) === 0
      ? `Paper ${next.p} (${next.name}) is today.`
      : `Paper ${next.p} (${next.name}) in ${daysBetween(t, next.date)} days.`
    : 'All papers are done.';
  $('#lead').textContent = `${nextText} Last update ${timeAgo(row.updated_at)}.`;
  $('#papers').innerHTML = EXAMS.map((e) => {
    const n = daysBetween(t, e.date);
    const p = paperPercent(S, e.p);
    return `<div class="pp${n < 0 ? ' past' : ''}"><b>P${e.p}</b><div><span class="nm">${e.name}</span><div class="bar" role="img" aria-label="${p}% revised"><i style="width:${p}%"></i></div></div><div class="d"><b>${p}%</b> revised<br>${fmtDay(e.date)}${n >= 0 ? ` · ${n}d` : ''}</div></div>`;
  }).join('');
}

function renderDash() {
  if (!current) return;
  const S = current.state;
  const t = today();
  renderHeader(S, current);

  const v = paceVerdict(S, t);
  const pace = $('#pace');
  pace.className = `pace${v.level === 'behind' || v.level === 'close' ? ' warn' : ''}`;
  pace.innerHTML = `<b>${esc(v.title)}</b> ${esc(v.text)}`;

  const budget = budgetFor(S, t);
  const studied = hoursOn(S, t);
  const inPlan = active(S.ch);
  const doneSteps = inPlan.reduce((a, c) => a + stepsDone(c), 0);
  const never = inPlan.filter((c) => !c.r[0] && daysBetween(t, EXAMS[c.p - 1].date) > 0).length;
  const st = streak(S, t);
  $('#kpis').innerHTML = [
    [`${fmtHours(studied)} / ${fmtHours(budget)} h`, 'studied today / planned', budget > 0 && studied === 0],
    [`${st} day${st === 1 ? '' : 's'}`, 'study streak', st === 0],
    [`${doneSteps} / ${inPlan.length * REVISIONS}`, 'revisions done', false],
    [String(never), 'chapters not revised yet', never > 0 && v.level === 'behind'],
  ].map(([b, s, bad]) => `<div class="kpi${bad ? ' bad' : ''}"><b>${b}</b><span>${s}</span></div>`).join('');

  $('#todayLabel').textContent = `${fmtDay(t)} · ${dayInfo(t).label}`;
  const items = todayItems(S, t);
  $('#todayList').innerHTML = items.length
    ? items.map((x) => `<li><div>${esc(x.c.n)}<span class="tm">Paper ${x.c.p} · ${STEP_NAMES[x.k]} · ≈${fmtHours(x.h)} h</span></div><span class="tag${x.done ? '' : ' red'}">${x.done ? '✓ Done' : 'Planned'}</span></li>`).join('')
    : '<li class="empty">Nothing planned for today.</li>';

  const days = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const hrs = days.map((d) => hoursOn(S, d));
  const scale = Math.max(S.hours || 8, ...hrs) || 1;
  $('#hist').innerHTML = days.map((d, i) => {
    const h = hrs[i];
    const label = parseDay(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    return `<div class="hrow${h === 0 ? ' zero' : ''}${d === t ? ' today' : ''}"><span class="lbl">${label}</span><div class="track"><i style="width:${(h / scale) * 100}%"></i></div><span class="v">${h ? fmtHours(h) : '0'}</span></div>`;
  }).join('');

  const open = (c) => daysBetween(t, EXAMS[c.p - 1].date) > 0;
  const weak = inPlan.filter((c) => c.c === 0 && open(c));
  const untouched = inPlan.filter((c) => c.w >= 10 && !c.r[0] && c.c !== 0 && open(c));
  const rows = [
    ...weak.map((c) => ({ c, tag: 'Marked weak', red: true })),
    ...untouched.map((c) => ({ c, tag: 'Not revised yet', red: false })),
  ].sort((a, b) => a.c.p - b.c.p).slice(0, 14);
  $('#attn').innerHTML = rows.length
    ? rows.map(({ c, tag, red }) => `<li><div>${esc(c.n)}<span class="tm">Paper ${c.p} · ${stepsDone(c)} of ${REVISIONS} revisions${c.r[0] ? ` · last ${fmtDay(c.r[stepsDone(c) - 1])}` : ''}</span></div><span class="tag${red ? ' red' : ''}">${tag}</span></li>`).join('')
    : '<li class="empty">Nothing flagged. No weak chapters marked, and every high-weight chapter has had at least one revision.</li>';

  $('#mtbl').innerHTML = `<thead><tr><th>Mock</th><th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>Total</th><th>Result</th></tr></thead><tbody>${MOCK_ROWS.map((r, i) => {
    const m = (S.mocks && S.mocks[i]) || {};
    const res = mockResult(S, i);
    const cells = [1, 2, 3, 4].map((p) => {
      const val = m[p];
      const has = val !== undefined && val !== '';
      return `<td class="${has && Number(val) < PASS_EACH ? 'low' : ''}">${has ? esc(val) : '–'}</td>`;
    }).join('');
    return `<tr><td>${r}</td>${cells}<td>${esc(res.total)}</td><td class="res${res.bad ? ' bad' : ''}">${esc(res.text)}</td></tr>`;
  }).join('')}</tbody>`;

  $('#live').textContent = `Live · last update ${timeAgo(current.updated_at)}`;
}

async function refetchCurrent() {
  if (!current) return;
  const { data, error } = await supabase.from('planners').select('owner,owner_email,state,updated_at').eq('owner', current.owner).maybeSingle();
  if (error || !data) return;
  if (isValidState(data.state)) {
    current = data;
    renderDash();
  }
}

function subscribe() {
  if (channel) supabase.removeChannel(channel);
  channel = supabase
    .channel(`planner-${current.owner}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'planners', filter: `owner=eq.${current.owner}` }, (payload) => {
      if (payload.new && isValidState(payload.new.state)) {
        current = { ...current, ...payload.new };
        renderDash();
      }
    })
    .subscribe();
  clearInterval(pollTimer);
  pollTimer = setInterval(refetchCurrent, 60000); // backup if realtime isn't enabled
}

function choose(owner) {
  current = planners.find((p) => p.owner === owner) || planners[0];
  try {
    localStorage.setItem(PICK_KEY, current.owner);
  } catch {
    /* ignore */
  }
  renderDash();
  subscribe();
}

async function load() {
  const { data, error } = await supabase
    .from('planners')
    .select('owner,owner_email,state,updated_at')
    .neq('owner', user.id)
    .order('updated_at', { ascending: false });
  if (error) {
    show('none');
    $('#noneText').textContent = `Couldn’t load: ${error.message}`;
    return;
  }
  planners = (data || []).filter((r) => isValidState(r.state));
  if (!planners.length) {
    show('none');
    $('#noneText').textContent = `You're signed in as ${user.email}. Ask her to open her planner, go to Setup → Sync and sharing, and share with exactly this email.`;
    resetHeader();
    return;
  }
  const pick = $('#pick');
  $('#pickWrap').hidden = planners.length < 2;
  pick.innerHTML = planners.map((p) => `<option value="${esc(p.owner)}">${esc(p.state.name || p.owner_email || 'Planner')}</option>`).join('');
  let saved = null;
  try {
    saved = localStorage.getItem(PICK_KEY);
  } catch {
    /* ignore */
  }
  const first = planners.some((p) => p.owner === saved) ? saved : planners[0].owner;
  pick.value = first;
  show('dash');
  choose(first);
}

function setUser(u) {
  user = u;
  if (!u) {
    if (channel) supabase.removeChannel(channel);
    clearInterval(pollTimer);
    current = null;
    resetHeader();
    show('gate');
    renderAuthForm($('#authBox'), { intro: 'Use the email address she shared her planner with.' });
    return;
  }
  load();
}

async function boot() {
  if (!supabase) {
    show('gate');
    $('#authBox').innerHTML = '<p class="sub">This site has no Supabase settings yet, so there is nothing to track. See the README.</p>';
    return;
  }
  const { data } = await supabase.auth.getSession();
  setUser(data.session ? data.session.user : null);
  supabase.auth.onAuthStateChange((event, session) => {
    const u = session ? session.user : null;
    if ((u && u.id) !== (user && user.id)) setUser(u);
  });
}

$('#pick').addEventListener('change', (e) => choose(e.target.value));
$('#recheck').addEventListener('click', () => user && load());
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-signout]')) supabase.auth.signOut();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refetchCurrent();
});
setInterval(() => current && renderDash(), 60000); // keep "x min ago" and today's date fresh

boot();
