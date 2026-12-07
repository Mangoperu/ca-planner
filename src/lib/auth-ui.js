import { supabase } from './supabase.js';
import { $ } from './ui.js';

/**
 * Email + password sign-in form, used by both pages.
 * Renders into `el` and resolves through Supabase's auth listener.
 */
export function renderAuthForm(el, { intro = '' } = {}) {
  el.innerHTML = `
    <form class="auth" novalidate>
      ${intro ? `<p class="sub">${intro}</p>` : ''}
      <div class="field"><label for="au-email">Email</label><input id="au-email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="au-pass">Password</label><input id="au-pass" type="password" autocomplete="current-password" minlength="6" required></div>
      <div class="row2">
        <button class="btn solid" data-mode="in">Sign in</button>
        <button class="btn" data-mode="up">Create account</button>
        <span class="msg" role="status" id="au-msg"></span>
      </div>
    </form>`;
  const form = $('form', el);
  const msg = $('#au-msg', el);
  let mode = 'in';
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b) mode = b.dataset.mode;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#au-email', el).value.trim().toLowerCase();
    const password = $('#au-pass', el).value;
    msg.className = 'msg';
    if (!email || password.length < 6) {
      msg.className = 'msg err';
      msg.textContent = 'Enter an email and a password of at least 6 characters.';
      return;
    }
    form.querySelectorAll('button').forEach((b) => (b.disabled = true));
    msg.textContent = mode === 'in' ? 'Signing in…' : 'Creating account…';
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    form.querySelectorAll('button').forEach((b) => (b.disabled = false));
    if (error) {
      msg.className = 'msg err';
      msg.textContent = error.message;
      return;
    }
    if (mode === 'up' && !data.session) {
      msg.textContent = 'Account created. Open the confirmation email, then sign in here.';
      return;
    }
    msg.textContent = 'Signed in.';
  });
}
