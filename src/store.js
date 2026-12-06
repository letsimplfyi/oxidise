export const fresh = () => ({
  version: 1,
  settings: { text: false, contrast: false, colour: false },
  steps: {},
});
export const blank = () => ({ done: false, attempts: 0, hints: 0, xp: 0, box: 0 });
const key = 'oxidise.progress';
const integer = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
export function restore(raw, known) {
  if (typeof raw !== 'string' || raw.length > 200000) throw Error('size');
  const p = JSON.parse(raw),
    out = fresh();
  if (p?.version !== 1 || !p.steps || typeof p.steps !== 'object' || Array.isArray(p.steps))
    throw Error('schema');
  for (const k of Object.keys(out.settings)) {
    if (typeof p.settings?.[k] !== 'boolean') throw Error('settings');
    out.settings[k] = p.settings[k];
  }
  for (const [id, r] of Object.entries(p.steps)) {
    if (
      !known.has(id) ||
      typeof r?.done !== 'boolean' ||
      !integer(r.attempts, 1000000) ||
      !integer(r.hints, 3) ||
      !integer(r.xp, 10) ||
      !integer(r.box, 5) ||
      (!r.done && r.xp)
    )
      throw Error('step');
    const { done, attempts, hints, xp, box } = r;
    out.steps[id] = { done, attempts, hints, xp, box };
  }
  return out;
}
export function load(ids) {
  try {
    const raw = localStorage.getItem(key);
    return { progress: raw === null ? fresh() : restore(raw, ids) };
  } catch {
    return { progress: fresh(), unavailable: true };
  }
}
export function save(p) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function record(p, id, event) {
  const r = { ...(p.steps[id] ?? blank()) };
  if (event === 'hint' && !r.done) r.hints = Math.min(3, r.hints + 1);
  if (event === 'wrong' || event === 'correct') r.attempts = Math.min(1000000, r.attempts + 1);
  if (event === 'wrong') r.box = 0;
  if (event === 'correct') {
    if (!r.done) r.xp = r.hints || r.attempts > 1 ? 4 : 10;
    r.box = Math.min(5, r.box + 1);
  }
  if (['read', 'correct', 'reveal'].includes(event)) r.done = true;
  return { ...p, steps: { ...p.steps, [id]: r } };
}
