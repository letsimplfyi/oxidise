import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import track from '../content/track.json' with { type: 'json' };
import { grade } from '../src/grader.js';
const used = new Set(),
  ids = new Set(),
  types = [
    'info',
    'mcq',
    'predict',
    'spot-bug',
    'fill',
    'reorder',
    'compile-or-not',
    'rewrite',
    'receipt-demo',
  ];
function id(v) {
  assert.match(v, /^[a-z][\w-]*$/);
  assert(!ids.has(v), v);
  ids.add(v);
}
function text(v) {
  assert(typeof v === 'string' && v.trim().length > 0);
}
id(track.id);
text(track.title);
for (const unit of track.units) {
  id(unit.id);
  text(unit.title);
  new URL(unit.source);
  for (const l of unit.levels) {
    id(l.id);
    text(l.title);
    const a = l.source;
    for (const k of ['author', 'title', 'changes']) text(a[k]);
    assert(a.step > 0);
    assert(new URL(a.url).hash);
    assert.equal(a.license, 'https://creativecommons.org/licenses/by-nc-sa/4.0/');
    assert.deepEqual(
      l.parts.map((p) => p.id),
      ['c', 'rust', 'compare'],
    );
    const steps = l.parts.flatMap((p) => p.steps);
    assert(steps.length >= 5 && steps.length <= 8);
    assert(steps.some((s) => s.type === 'compile-or-not'));
    assert(!l.boss || steps.filter((s) => s.type === 'rewrite').length >= 2);
    for (const s of steps) {
      id(s.id);
      text(s.prompt);
      assert(types.includes(s.type));
      used.add(s.type);
      if (s.code || s.capture || ['compile-or-not', 'receipt-demo'].includes(s.type)) {
        assert.notEqual(s.captured, false, `${s.id}: capture pending`);
        text(s.code);
        assert.equal(s.capture, `captures/${s.id}.txt`);
        const out = readFileSync('content/' + s.capture, 'utf8');
        assert.match(out, /^Toolchain: (gcc|rustc).*\d+\.\d+/);
        assert(out.includes(createHash('sha256').update(s.code).digest('hex')));
        assert.match(out, /^Date: \d{4}-\d\d-\d\dT/m);
      }
      if (['info', 'receipt-demo'].includes(s.type)) continue;
      assert(s.hints.length >= 1 && s.hints.length <= 3);
      s.hints.forEach(text);
      if (['compile-or-not', 'mcq', 'predict'].includes(s.type)) {
        assert(s.options.length >= 2 && Number.isInteger(s.answer) && s.options[s.answer]);
        for (const o of s.options) {
          text(o.label);
          text(o.why);
        }
      } else if (s.type === 'reorder') {
        assert.equal(s.controls, 'buttons');
        assert.deepEqual(
          s.answer.toSorted((a, b) => a - b),
          s.lines.map((_, i) => i),
        );
      } else if (s.type === 'spot-bug') {
        assert(Number.isInteger(s.answer) && s.lines[s.answer]);
      } else {
        text(s.skeleton);
        assert(s.skeleton.includes('___') && s.accepted.length);
        for (const a of s.accepted) {
          text(a);
          assert(grade(s, a).ok);
        }
      }
    }
    const rows = l.parts[2].steps[0].rows;
    assert.equal(rows.length, 4);
    rows.forEach(text);
  }
}
assert.deepEqual([...used].sort(), types.sort());
console.log('Curriculum, exercises and capture fingerprints verified.');
