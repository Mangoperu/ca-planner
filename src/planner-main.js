import './styles/base.css';
import './styles/planner.css';
import { EXAMS, MOCK_ROWS, PASS_EACH, START_DAY, LAST_DAY } from './data/syllabus.js';
import { today, daysBetween, fmtDay, parseDay, addDays } from './lib/dates.js';
import { freshState, stepsDone, dayInfo, paperPercent, mockResult, REVISIONS } from './lib/planner.js';
import {
  tasksOn, leftOver, paperProgress, tickTask, untickTask, calStreak, calendarVerdict, allTasks,
  addTask, updateTask, removeTask,
} from './lib/calendar.js';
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
  $('#hsub').textContent = `${S().name ? `For ${S().name} · ` : ''}CA Foundation, January 2027`;
  $('#papers').innerHTML = EXAMS.map((e) => {
    const n = daysBetween(t, e.date);
    const p = paperProgress(S(), e.p).pct;
    return `<div class="pp${n < 0 ? ' past' : ''}"><b>P${e.p}</b><div><span class="nm">${e.name}</span><div class="bar" role="img" aria-label="${p}% of your calendar done"><i style="width:${p}%"></i></div></div><div class="d"><b>${p}%</b> done<br>${fmtDay(e.date)}${n >= 0 ? ` · ${n}d` : ''}</div></div>`;
  }).join('');
}

const PAPER = Object.fromEntries(EXAMS.map((e) => [e.p, e.name]));

function taskRow(x, from) {
  return `<li class="task${x.done ? ' done' : ''}">
    <button class="tick" data-a="${x.done ? 'cuntick' : 'ctick'}" data-id="${esc(x.id)}" aria-label="${x.done ? 'Undo' : 'Mark done'}: ${esc(PAPER[x.p])}, ${esc(x.label)}">${x.done ? '✓' : ''}</button>
    <div><span class="tn">${esc(x.label)}</span><span class="tm">${esc(PAPER[x.p])}${from ? ` · from ${fmtDay(x.d)}` : ''}</span></div>
    <span class="hrs">P${x.p}</span></li>`;
}

function renderToday() {
  const t = today();
  const info = dayInfo(t);
  const items = tasksOn(S(), t);
  const late = leftOver(S(), t);
  $('#tdTitle').textContent = `Today, ${fmtDay(t)}`;
  $('#tdSub').textContent = info.type === 'study' ? 'Your calendar for today' : info.label;
  const doneToday = items.filter((x) => x.done).length;
  $('#budget').innerHTML = items.length ? `<b>${doneToday} / ${items.length}</b><span>tasks done today</span>` : '';
  const v = calendarVerdict(S(), t);
  const pace = $('#pace');
  pace.className = `pace${v.level === 'behind' ? ' warn' : ''}`;
  pace.innerHTML = `<b>${esc(v.title)}</b> ${esc(v.text)}`;
  const empty = info.type === 'before' ? 'Nothing to do yet. Get your notes and ICAI modules ready.' : info.type === 'exam' ? 'All the best. You’ve prepared for this.' : 'Nothing in your calendar for today.';
  $('#tasks').innerHTML = items.length ? items.map((x) => taskRow(x)).join('') : `<li class="empty">${empty}</li>`;
  $('#lateWrap').hidden = !late.length;
  $('#late').innerHTML = late.map((x) => taskRow(x, true)).join('');
  const all = allTasks(S());
  $('#stats').innerHTML = `<span><b>${all.filter((x) => x.done).length}</b>of ${all.length} calendar tasks done</span><span><b>${late.length}</b>left from earlier days</span><span><b>${calStreak(S(), t)}</b>day streak</span>`;
}

let editing = false;
function renderChapters() {
  $('#chlist').innerHTML = EXAMS.map((e) => {
    const rows = S().ch.filter((c) => c.p === e.p).map((c) => {
      const k = stepsDone(c);
      const meta = [c.w >= 12 ? '<span class="hi">High weight</span>' : '', k ? `Revised ${fmtDay(c.r[k - 1])}` : ''].filter(Boolean).join(' · ');
      if (c.skip) {
        return `<div class="crow skipped" data-id="${esc(c.id)}"><div class="cn"><b>${esc(c.n)}</b><span class="w">Skipped</span></div>
        <div class="ctl"><button class="btn" data-a="skip" aria-label="Add back: ${esc(c.n)}">Add back</button>${editing ? '<button class="del" data-a="del">Remove</button>' : ''}</div></div>`;
      }
      return `<div class="crow" data-id="${esc(c.id)}"><div class="cn"><b>${esc(c.n)}</b>${meta ? `<span class="w">${meta}</span>` : ''}</div>
        <div class="ctl"><div class="seg">${[...Array(REVISIONS).keys()].map((i) => `<button class="${c.r[i] ? 'on' : ''}" data-a="r" data-i="${i}" aria-pressed="${!!c.r[i]}" aria-label="Revision ${i + 1} of ${esc(c.n)}">R${i + 1}</button>`).join('')}</div>
        <div class="seg cf">${['Weak', 'OK', 'Strong'].map((l, i) => `<button class="${c.c === i ? 'on' : ''}" data-a="c" data-i="${i}" aria-pressed="${c.c === i}">${l}</button>`).join('')}</div>
        <button class="skipb" data-a="skip" aria-label="Skip: ${esc(c.n)}">Skip</button>
        ${editing ? '<button class="del" data-a="del">Remove</button>' : ''}</div></div>`;
    }).join('');
    const add = editing ? `<form class="add" data-p="${e.p}"><input name="n" placeholder="Add a chapter to Paper ${e.p}" maxlength="90" aria-label="New chapter for Paper ${e.p}"><button class="btn">Add</button></form>` : '';
    return `<section class="pap"><div class="paph"><h3>Paper ${e.p} · ${e.name}</h3><span>${paperPercent(S(), e.p)}% revised</span></div>${rows}${add}</section>`;
  }).join('');
}

let calEditing = false;
const SHORT = { 1: 'Accounts', 2: 'Law', 3: 'Maths', 4: 'Eco' };
const subjectSelect = (p, attrs) =>
  `<select ${attrs}>${EXAMS.map((e) => `<option value="${e.p}"${e.p === p ? ' selected' : ''}>${SHORT[e.p]}</option>`).join('')}</select>`;

function renderCalendar() {
  const t = today();
  const days = [];
  for (let d = START_DAY; d <= LAST_DAY; d = addDays(d, 1)) days.push(d);
  $('#calSub').textContent = calEditing
    ? 'Change, remove or add tasks for any day. Changes save as you type.'
    : 'From 10 December to the last paper on 9 January.';
  $('#days').innerHTML = days.map((d) => {
    const info = dayInfo(d);
    const items = tasksOn(S(), d);
    const pd = parseDay(d);
    const dt = `<div class="dt">${pd.getDate()} ${pd.toLocaleDateString('en-IN', { month: 'short' })}<small>${pd.toLocaleDateString('en-IN', { weekday: 'long' })}${d === t ? ' · today' : ''}</small></div>`;
    if (calEditing) {
      const rows = items.map((x) => `<div class="edrow" data-d="${d}" data-id="${esc(x.id)}">
          ${subjectSelect(x.p, `data-f="p" aria-label="Subject"`)}
          <input data-f="label" value="${esc(x.label)}" maxlength="80" aria-label="Task">
          <button class="del" data-a="tdel" aria-label="Remove ${esc(x.label)}">Remove</button></div>`).join('');
      const add = `<form class="edadd" data-d="${d}">${subjectSelect(1, 'name="p" aria-label="Subject"')}<input name="label" maxlength="80" placeholder="Add a task" aria-label="New task for ${fmtDay(d)}"><button class="btn">Add</button></form>`;
      const note = info.type === 'study' ? '' : `<div class="lb">${esc(info.label)}</div>`;
      return `<li class="day editing ${info.type}${d === t ? ' now' : ''}" id="day-${d}">${dt}<div>${note}${rows}${add}</div></li>`;
    }
    const label = info.type === 'study' ? (items.length ? '' : 'Nothing planned') : info.label;
    const list = items.map((x) => `<span class="chip${x.done ? ' done' : ''}">${x.done ? '✓ ' : ''}P${x.p} · ${esc(x.label)}</span>`).join('');
    const done = items.filter((x) => x.done).length;
    return `<li class="day ${info.type}${d === t ? ' now' : ''}" id="day-${d}">${dt}
      <div>${label ? `<div class="lb">${esc(label)}</div>` : ''}${list ? `<div class="chips">${list}</div>` : ''}</div><span class="hrs">${items.length ? `${done}/${items.length}` : ''}</span></li>`;
  }).join('');
}

function setCalEditing(on) {
  calEditing = on;
  $('#calEdit').setAttribute('aria-pressed', String(on));
  $('#calEdit').textContent = on ? 'Done editing' : 'Edit calendar';
  renderCalendar();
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
  if (a === 'ctick' || a === 'cuntick') {
    if (a === 'ctick') tickTask(S(), b.dataset.id, t);
    else untickTask(S(), b.dataset.id);
    save();
    refresh();
    return;
  }
  if (a === 'tdel') {
    const r = b.closest('.edrow');
    removeTask(S(), r.dataset.d, r.dataset.id);
    save();
    renderCalendar();
    renderHead();
    renderToday();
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
  // Clears ticks and chapter progress; keeps her name, skips are reset, her edited calendar stays.
  store.replace(Object.assign(freshState(), { hours: S().hours, name: S().name, ...(S().plan ? { plan: S().plan } : {}) }));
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

// Editing her calendar
$('#calEdit').addEventListener('click', () => setCalEditing(!calEditing));
$('#editToday').addEventListener('click', () => {
  $$('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === 'cal')));
  $$('.view').forEach((v) => (v.hidden = v.id !== 'v-cal'));
  setCalEditing(true);
  const el = document.getElementById(`day-${today()}`) || document.getElementById(`day-${START_DAY}`);
  if (el) el.scrollIntoView({ block: 'center' });
});
$('#days').addEventListener('input', (ev) => {
  const r = ev.target.closest('.edrow');
  if (!r || !ev.target.dataset.f) return;
  updateTask(S(), r.dataset.d, r.dataset.id, { [ev.target.dataset.f]: ev.target.value });
  save();
  renderHead();
  renderToday();
});
$('#days').addEventListener('change', (ev) => {
  const r = ev.target.closest('.edrow');
  if (!r) return;
  if (ev.target.dataset.f === 'p') {
    updateTask(S(), r.dataset.d, r.dataset.id, { p: ev.target.value });
    save();
    renderHead();
    renderToday();
  }
  if (ev.target.dataset.f === 'label' && !ev.target.value.trim()) {
    removeTask(S(), r.dataset.d, r.dataset.id); // emptied: remove it
    save();
    renderCalendar();
    renderHead();
    renderToday();
  }
});
$('#days').addEventListener('submit', (ev) => {
  const f = ev.target.closest('.edadd');
  if (!f) return;
  ev.preventDefault();
  const d = f.dataset.d;
  const p = f.p.value;
  if (!addTask(S(), d, p, f.label.value)) return;
  save();
  renderCalendar();
  renderHead();
  renderToday();
  const again = $(`.edadd[data-d="${d}"]`);
  again.p.value = p; // keep the subject for the next one
  again.label.focus();
});
