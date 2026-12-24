// node --test tests/animation-timing.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../AnimationTiming.js'), 'utf8');
const timing = vm.runInNewContext(source + '\ntiming');

test('preserves the original durations and close schedule', () => {
  for (const entry of [undefined, null, {}, { id: 'plugin' }])
    assert.deepEqual({ ...timing(entry) }, { open: 231, close: 278, fade: 160, fadeDelay: 218, hideDelay: 378 });
});

test('validates fields independently and respects explicit zero', () => {
  for (const value of [-1, 1.5, 10001, Infinity, NaN, '100', true, null, [], {}]) {
    const t = timing({ openDuration: value, closeDuration: 0, fadeDuration: 45 });
    assert.deepEqual({ ...t }, { open: 231, close: 0, fade: 45, fadeDelay: 0, hideDelay: 45 });
  }
  assert.equal(timing({ openDuration: 10000 }).open, 10000);
});

test('zero skips all overview transitions', () => {
  const t = timing({ openDuration: 0, closeDuration: 0, fadeDuration: 0 });
  assert.deepEqual({ ...t }, { open: 0, close: 0, fade: 0, fadeDelay: 0, hideDelay: 0 });
});

test('a short fade or close never cuts off the other transition', () => {
  for (const close of [0, 1, 59, 60, 95, 278, 10000]) {
    for (const fade of [0, 1, 59, 60, 160, 10000]) {
      const t = timing({ closeDuration: close, fadeDuration: fade });
      assert.ok(t.fadeDelay >= 0);
      assert.equal(t.hideDelay, Math.max(close, fade, close + fade - 60));
    }
  }
});
