// Only the small grammar of a lesson gap is accepted, not arbitrary Rust programs.
function tokens(code) {
  const pieces = code.match(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|[\w]+|::|->|=>|\S/g) ?? [];
  return pieces.filter((p) => !p.startsWith('//') && !p.startsWith('/*'));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function grade(s, value) {
  if (s.accepted) {
    const input = tokens(value);
    const contains = (pattern) => {
      const t = tokens(pattern);
      return input.some((_, i) => same(input.slice(i, i + t.length), t));
    };
    for (const r of s.forbidden ?? []) if (contains(r.pattern)) return { ok: false, why: r.feedback };
    for (const r of s.required ?? []) if (!contains(r.pattern)) return { ok: false, why: r.feedback };
    const ok = s.accepted.some((a) => same(input, tokens(a)));
    return { ok, why: ok ? s.why : s.hints[0] };
  }
  const ok = same(value, s.answer);
  return { ok, why: s.options?.[value]?.why ?? (ok ? s.why : s.hints[0]) };
}
export function solution(s) {
  return (
    s.accepted?.[0] ??
    s.options?.[s.answer]?.label ??
    (Array.isArray(s.answer) ? s.answer.map((i) => s.lines[i]).join('\n') : s.lines[s.answer])
  );
}
