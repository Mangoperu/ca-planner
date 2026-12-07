import './styles/base.css';
import './styles/planner.css';
import { EXAMS, MOCK_ROWS, PASS_EACH } from './data/syllabus.js';
import { today, daysBetween, fmtDay, fmtHours, parseDay } from './lib/dates.js';
import {
  STEP_NAMES, freshState, stepsDone, budgetFor, dayInfo, hoursOn, todayItems,
  simulate, paceVerdict, paperPercent, streak, mockResult, tick, untick, active, REVISIONS,
} from './lib/planner.js';
import { createStore } from './lib/store.js';
import { renderAuthForm } from './lib/auth-ui.js';
import { supabase } from './lib/supabase.js';
import { $, $$, esc } from './lib/ui.js';

const store = createStore({
  onRemoteChange: () => renderAll(),
  onStatus: (text, level) => {
    const el = $('#sync');
    el.textContent = text;
    el.classList.toggle('err', level === 'err');
  },
  onUser: (user) => renderAccount(user),
});
const S = () => store.state;
const save = () => {
  store.save();
  $('#bk').value = JSON.stringify(S());
};

const weightLabel = (w) => (w >= 12 ? ['High weight', 'hi'] : w >= 7 ? ['Medium weight', ''] : ['Lower weight', '']);

function renderHead() {
  const t = today();
  const next = EXAMS.find((e) => e.date >= t);
  if (next) {
    const n = daysBetween(t, next.date);
    $('#cdn').textContent = n === 0 ? 'Today' : String(n);
    $('#cdl').textContent = n === 0 ? `Paper ${next.p} is today. You’ve got this.` : `${n === 1 ? 'day' : 'days'} to Paper ${next.p}, ${next.name}`;
  } else {
    $('#cdn').textContent = 'Done';
    $('#cdl').textContent = 'All four papers written';
  }
  $('#hsub').textContent = `${S().name ? `For ${S().name}. ` : ''}January 2027 attempt. Tick chapters as you revise them; the plan rebuilds itself.`;
  $('#papers').innerHTML = EXAMS.map((e) => {
    const n = daysBetween(t, e.date);
    const p = paperPercent(S(), e.p);
    return `<div class="pp${n < 0 ? ' past' : ''}"><b>P${e.p}</b><div><span class="nm">${e.name}</span><div class="bar" role="img" aria-label="${p}% revised"><i style="width:${p}%"></i></div></div><div class="d"><b>${p}%</b> revised<br>${fmtDay(e.date)}${n >= 0 ? ` · ${n}d` : ''}</div></div>`;
  }).join('');
}

let justTicked = '';
function renderToday() {
  const t = today();
  const info = dayInfo(t);
  const b = budgetFor(S(), t);
  const done = hoursOn(S(), t);
  $('#tdTitle').textContent = `Today, ${fmtDay(t)}`;
  $('#tdSub').textContent = info.label;
  $('#budget').innerHTML = b > 0 ? `<b>${fmtHours(done)} / ${fmtHours(b)} h</b><span>studied / planned</span>` : '';
  const v = paceVerdict(S(), t);
  const pace = $('#pace');
  pace.className = `pace${v.level === 'behind' || v.level === 'close' ? ' warn' : ''}`;
  pace.innerHTML = `<b>${esc(v.title)}</b> ${esc(v.text)}`;
  const items = todayItems(S(), t);
  $('#tasks').innerHTML = items.length
    ? items.map((x) => `<li class="task${x.done ? ' done' : ''}${x.done && justTicked === `${x.c.id}:${x.k}` ? ' just' : ''}">
        <button class="tick" data-a="${x.done ? 'untick' : 'tick'}" data-id="${esc(x.c.id)}" data-k="${x.k}" aria-label="${x.done ? 'Undo' : 'Mark done'}: ${esc(x.c.n)}, ${STEP_NAMES[x.k]}">${x.done ? '✓' : ''}</button>
        <div><span class="tn">${esc(x.c.n)}</span><span class="tm">Paper ${x.c.p} · ${STEP_NAMES[x.k]}</span>${x.why.length ? `<div class="chips">${x.why.map(([w, hot]) => `<span class="chip${hot ? ' hot' : ''}">${esc(w)}</span>`).join('')}</div>` : ''}</div>
        <span class="hrs">≈${fmtHours(x.h)} h</span></li>`).join('')
    : `<li class="empty">${b > 0 ? 'Nothing due today. Every chapter is done or resting before its next revision. Solve a past paper instead.' : info.type === 'before' ? `${esc(info.label)}. Get your notes and ICAI modules ready.` : 'No revision planned today.'}</li>`;
  justTicked = ''; // animate the highlighter once, not on every redraw
  const inPlan = active(S().ch);
  const total = inPlan.length * REVISIONS;
  const doneSteps = inPlan.reduce((a, c) => a + stepsDone(c), 0);
  $('#stats').innerHTML = `<span><b>${doneSteps}</b>of ${total} revisions done</span><span><b>${inPlan.filter((c) => c.r[0]).length}</b>of ${inPlan.length} chapters revised once</span><span><b>${streak(S(), t)}</b>day streak</span>`;
}

let editing = false;
function renderChapters() {
  $('#chlist').innerHTML = EXAMS.map((e) => {
    const rows = S().ch.filter((c) => c.p === e.p).map((c) => {
      const [wt, wc] = weightLabel(c.w);
      const k = stepsDone(c);
      if (c.skip) {
        return `<div class="crow skipped" data-id="${esc(c.id)}"><div class="cn"><b>${esc(c.n)}</b><span class="w">Skipped · not in your plan</span></div>
        <div class="ctl"><button class="btn" data-a="skip" aria-label="Add back: ${esc(c.n)}">Add back</button>${editing ? '<button class="del" data-a="del">Remove</button>' : ''}</div></div>`;
      }
      return `<div class="crow" data-id="${esc(c.id)}"><div class="cn"><b>${esc(c.n)}</b><span class="w ${wc}">${wt}${k ? ` · last revised ${fmtDay(c.r[k - 1])}` : ''}</span></div>
        <div class="ctl"><div class="seg">${[...Array(REVISIONS).keys()].map((i) => `<button class="${c.r[i] ? 'on' : ''}" data-a="r" data-i="${i}" aria-pressed="${!!c.r[i]}" aria-label="Revision ${i + 1} of ${esc(c.n)}">R${i + 1}</button>`).join('')}</div>
        <div class="seg cf">${['Weak', 'OK', 'Strong'].map((l, i) => `<button class="${c.c === i ? 'on' : ''}" data-a="c" data-i="${i}" aria-pressed="${c.c === i}">${l}</button>`).join('')}</div>
        <button class="skipb" data-a="skip" aria-label="Skip: ${esc(c.n)}">Skip</button>
        ${editing ? '<button class="del" data-a="del">Remove</button>' : ''}</div></div>`;
    }).join('');
    const add = editing ? `<form class="add" data-p="${e.p}"><input name="n" placeholder="Add a chapter to Paper ${e.p}" maxlength="90" aria-label="New chapter for Paper ${e.p}"><button class="btn">Add</button></form>` : '';
    return `<section class="pap"><div class="paph"><h3>Paper ${e.p} · ${e.name}</h3><span>${paperPercent(S(), e.p)}% revised</span></div>${rows}${add}</section>`;
  }).join('');
}

function renderCalendar() {
  const t = today();
  const days = simulate(S(), t).days.filter((x) => x.info.type !== 'before');
  $('#days').innerHTML = days.map((x) => {
    const h = x.plan.reduce((a, p) => a + p.h, 0);
    const d = parseDay(x.d);
    const chips = x.plan.map((p) => `<span class="chip">P${p.p} · ${esc(p.n.length > 38 ? `${p.n.slice(0, 36)}…` : p.n)} · ${p.k < 3 ? `R${p.k + 1}` : 'skim'}</span>`).join('');
    return `<li class="day ${x.info.type}${x.d === t ? ' now' : ''}"><div class="dt">${d.getDate()} ${d.toLocaleDateString('en-IN', { month: 'short' })}<small>${d.toLocaleDateString('en-IN', { weekday: 'long' })}${x.d === t ? ' · today' : ''}</small></div>
      <div><div class="lb">${esc(x.info.label)}</div>${chips ? `<div class="chips">${chips}</div>` : ''}</div><span class="hrs">${h ? `≈${fmtHours(h)} h` : ''}</span></li>`;
  }).join('');
}

function renderMocks() {
  $('#mtbl').innerHTML = `<thead><tr><th>Mock</th><th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>Total</th><th>Result</th></tr></thead><tbody>${MOCK_ROWS.map((r, i) => {
    const m = S().mocks[i] || {};
    const res = mockResult(S(), i);
    const cells = [1, 2, 3, 4].map((p) => {
      const v = m[p] ?? '';
      return `<td><input type="number" inputmode="decimal" min="0" max="100" step="0.25" value="${esc(v)}" data-m="${i}" data-p="${p}" class="${v !== '' && Number(v) < PASS_EACH ? 'low' : ''}" aria-label="${r}, Paper ${p}"></td>`;
    }).join('');
    return `<tr><td>${r}</td>${cells}<td id="mt${i}">${res.total}</td><td class="res${res.bad ? ' bad' : ''}" id="mr${i}">${esc(res.text)}</td></tr>`;
  }).join('')}</tbody>`;
}

function renderSetup() {
  $('#hrs').innerHTML = Array.from({ length: 11 }, (_, i) => i + 4).map((h) => `<option value="${h}"${h === S().hours ? ' selected' : ''}>${h} hours</option>`).join('');
  $('#nm').value = S().name || '';
  $('#bk').value = JSON.stringify(S());
}

async function renderViewers() {
  const list = $('#viewers');
  try {
    const emails = await store.listViewers();
    list.innerHTML = emails.length
      ? emails.map((e) => `<li><span>${esc(e)}</span><button data-unshare="${esc(e)}">Stop sharing</button></li>`).join('')
      : '<li class="msg">Not shared with anyone yet.</li>';
  } catch (err) {
    list.innerHTML = `<li class="msg err">${esc(err.message)}</li>`;
  }
}

function renderAccount(user) {
  const box = $('#authBox');
  if (!supabase) {
    box.innerHTML = '<p class="sub">Sync isn’t set up on this site yet. Progress is saved on this device; use the backup code below to move it.</p>';
    return;
  }
  $('#signedIn').hidden = !user;
  box.hidden = !!user;
  if (user) {
    $('#meEmail').textContent = user.email;
    renderViewers();
  } else {
    renderAuthForm(box, { intro: 'Sign in so your progress syncs between your phone and laptop, and so you can share it.' });
  }
}

function refresh() {
  renderHead();
  renderToday();
  renderCalendar();
  if (!$('#v-chapters').hidden) renderChapters();
}
function renderAll() {
  renderHead();
  renderToday();
  renderChapters();
  renderCalendar();
  renderMocks();
  renderSetup();
}

// Events
document.addEventListener('click', (ev) => {
  const tab = ev.target.closest('.tab');
  if (tab) {
    $$('.tab').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
    $$('.view').forEach((v) => (v.hidden = v.id !== `v-${tab.dataset.v}`));
    if (tab.dataset.v === 'chapters') renderChapters();
    if (tab.dataset.v === 'cal') renderCalendar();
    return;
  }
  const b = ev.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a;
  const t = today();
  if (a === 'tick' || a === 'untick') {
    (a === 'tick' ? tick : untick)(S(), b.dataset.id, Number(b.dataset.k), t);
    justTicked = a === 'tick' ? `${b.dataset.id}:${b.dataset.k}` : '';
    save();
    refresh();
    return;
  }
  const row = b.closest('.crow');
  if (!row) return;
  const c = S().ch.find((x) => x.id === row.dataset.id);
  if (!c) return;
  const i = Number(b.dataset.i);
  if (a === 'r') {
    if (c.r[i]) {
      for (let j = i; j < 3; j++) c.r[j] = null;
      S().log = S().log.filter((l) => !(l.id === c.id && l.k >= i && l.k < 3));
    } else {
      for (let j = 0; j <= i; j++) if (!c.r[j]) {
        c.r[j] = t;
        S().log.push({ d: t, id: c.id, k: j });
      }
    }
  }
  if (a === 'c') c.c = c.c === i ? -1 : i;
  if (a === 'skip') {
    if (c.skip) delete c.skip;
    else c.skip = true;
  }
  if (a === 'del') {
    S().ch = S().ch.filter((x) => x !== c);
    S().log = S().log.filter((l) => l.id !== c.id);
  }
  save();
  renderChapters();
  refresh();
});

document.addEventListener('submit', (ev) => {
  const f = ev.target.closest('.add');
  if (!f) return;
  ev.preventDefault();
  const n = f.n.value.trim();
  if (!n) return;
  S().next = (S().next || S().ch.length) + 1;
  S().ch.push({ id: `c${S().next}x`, p: Number(f.dataset.p), n, w: 5, r: [null, null, null], c: -1 });
  save();
  renderChapters();
  refresh();
});

$('#editBtn').addEventListener('click', () => {
  editing = !editing;
  $('#editBtn').setAttribute('aria-pressed', String(editing));
  $('#editBtn').textContent = editing ? 'Done editing' : 'Edit chapter list';
  renderChapters();
});

$('#mtbl').addEventListener('input', (ev) => {
  const el = ev.target;
  if (!el.dataset.m) return;
  const i = el.dataset.m;
  const p = el.dataset.p;
  S().mocks[i] = S().mocks[i] || {};
  const v = el.value.trim();
  if (v === '') delete S().mocks[i][p];
  else S().mocks[i][p] = Math.max(0, Math.min(100, Number(v)));
  el.classList.toggle('low', v !== '' && Number(v) < PASS_EACH);
  const r = mockResult(S(), i);
  $(`#mt${i}`).textContent = r.total;
  $(`#mr${i}`).textContent = r.text;
  $(`#mr${i}`).classList.toggle('bad', r.bad);
  save();
});

$('#hrs').addEventListener('change', (e) => {
  S().hours = Number(e.target.value);
  save();
  refresh();
});
$('#nm').addEventListener('input', (e) => {
  S().name = e.target.value.slice(0, 40);
  save();
  renderHead();
});
$('#copyBk').addEventListener('click', async () => {
  const ta = $('#bk');
  try {
    await navigator.clipboard.writeText(ta.value);
    $('#copyBk').textContent = 'Copied';
  } catch {
    ta.select();
    $('#copyBk').textContent = 'Selected: press Copy';
  }
  setTimeout(() => ($('#copyBk').textContent = 'Copy backup'), 2500);
});
$('#doRs').addEventListener('click', () => {
  let o = null;
  try {
    o = JSON.parse($('#rs').value);
  } catch {
    /* handled below */
  }
  if (!store.replace(o)) {
    $('#rsMsg').textContent = 'That doesn’t look like a backup code.';
    return;
  }
  renderAll();
  $('#rs').value = '';
  $('#rsMsg').textContent = 'Restored.';
});
let armed = 0;
$('#reset').addEventListener('click', () => {
  const b = $('#reset');
  if (!armed) {
    armed = setTimeout(() => {
      armed = 0;
      b.textContent = 'Reset all progress';
    }, 4000);
    b.textContent = 'Tap again to erase everything';
    return;
  }
  clearTimeout(armed);
  armed = 0;
  b.textContent = 'Reset all progress';
  store.replace(Object.assign(freshState(), { hours: S().hours, name: S().name }));
  renderAll();
});

$('#shareForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const input = $('#shareEmail');
  const email = input.value.trim().toLowerCase();
  const msg = $('#shareMsg');
  msg.className = 'msg';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    msg.className = 'msg err';
    msg.textContent = 'Enter a valid email.';
    return;
  }
  if (store.user && email === store.user.email) {
    msg.className = 'msg err';
    msg.textContent = 'That’s your own email.';
    return;
  }
  msg.textContent = 'Sharing…';
  try {
    await store.addViewer(email);
    input.value = '';
    msg.textContent = `Shared with ${email}. They can open the progress page and sign in with this email.`;
    renderViewers();
  } catch (err) {
    msg.className = 'msg err';
    msg.textContent = err.message;
  }
});
$('#viewers').addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-unshare]');
  if (!b) return;
  b.disabled = true;
  try {
    await store.removeViewer(b.dataset.unshare);
  } catch (err) {
    $('#shareMsg').className = 'msg err';
    $('#shareMsg').textContent = err.message;
  }
  renderViewers();
});
$('#signOut').addEventListener('click', () => store.signOut());

renderAll();
renderAccount(null);
store.init();

// Roll over to the new day if the tab stays open past midnight.
let lastDay = today();
setInterval(() => {
  if (today() !== lastDay) {
    lastDay = today();
    refresh();
  }
}, 60000);
