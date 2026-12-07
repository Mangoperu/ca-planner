// Dates are plain local 'YYYY-MM-DD' strings. Never use toISOString (UTC) here.
const pad = (n) => String(n).padStart(2, '0');

export const toDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s, n) => {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return toDay(d);
};
/** Whole days from a to b (b - a). */
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
export const today = () => toDay(new Date());
export const fmtDay = (s) =>
  parseDay(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtHours = (n) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
