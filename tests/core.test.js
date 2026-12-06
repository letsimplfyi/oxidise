import test from 'node:test';
import assert from 'node:assert/strict';
import { grade } from '../src/grader.js';
import { record, fresh, restore, load, save } from '../src/store.js';
const gap = {
  accepted: ['v.push(x);', 'Vec::push(&mut v,x);'],
  required: [{ pattern: 'push', feedback: 'missing push' }],
  forbidden: [{ pattern: '.unwrap()', feedback: 'avoid unwrap' }],
  hints: ['transfer x'],
  why: 'move',
};
test('rewrite accepts token-equivalent alternatives, rejects decoys and unsafe shortcuts', () => {
  for (const v of ['v /* hi */ .push( x );', 'Vec :: push(&mut v, x); // move']) assert(grade(gap, v).ok);
  for (const v of [
    '// v.push(x);',
    '"v.push(x);"',
    'v.pu sh(x);',
    'v.push(y);',
    'v.push(x);oops',
    'v.push(x)',
  ])
    assert(!grade(gap, v).ok);
  assert.equal(grade(gap, 'v.push(x.unwrap());').why, 'avoid unwrap');
  assert.equal(grade(gap, 'vec![]').why, 'missing push');
});
test('wrong, hinted and revealed answers persist without duplicate awards', () => {
  const ids = new Set(['a', 'b', 'c']);
  let p = record(fresh(), 'a', 'correct');
  p = record(p, 'a', 'correct');
  assert.equal(p.steps.a.xp, 10);
  p = record(record(record(p, 'b', 'wrong'), 'b', 'hint'), 'b', 'correct');
  assert.equal(p.steps.b.xp, 4);
  assert.equal(p.steps.b.attempts, 2);
  p = record(p, 'c', 'reveal');
  assert.equal(p.steps.c.xp, 0);
  assert.deepEqual(restore(JSON.stringify(p), ids), p);
  for (const bad of [
    null,
    {},
    { ...p, version: 2 },
    { ...p, steps: { other: p.steps.a } },
    { ...p, steps: { a: { ...p.steps.a, xp: -5 } } },
  ])
    assert.throws(() => restore(JSON.stringify(bad), ids));
});
test('blocked storage keeps an in-memory game', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw Error();
    },
  });
  try {
    assert(load(new Set()).unavailable);
    assert(!save(fresh()));
  } finally {
    delete globalThis.localStorage;
  }
});
