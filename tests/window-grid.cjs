// node --test tests/window-grid.cjs (no dependencies)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../WindowGrid.js'), 'utf8');
const layout = vm.runInNewContext(source + '\nlayout');
const arrange = (...args) => layout(...args).rects;
const wide = { x: 22, y: 170, w: 1492, h: 680 };
const size = { w: 980, h: 650 };

test('leave the empty and single-window layouts alone', () => {
  assert.equal(arrange([], wide, 20, 44).length, 0);
  assert.equal(arrange([size], wide, 20, 44).length, 0);
});

test('two overlapping windows can sit side by side or stack on a portrait monitor', () => {
  const pair = [size, size];
  const [a, b] = arrange(pair, wide, 20, 44);
  assert.equal(a.y, b.y);
  assert.ok(a.x + a.w < b.x);
  const [c, d] = arrange(pair, { ...wide, w: 680, h: 1492 }, 20, 44);
  assert.equal(c.x, d.x);
  assert.ok(c.y + c.h + 44 < d.y);
});

test('centre the final row', () => {
  const area = { ...wide, w: 1000 };
  const grid = arrange([size, size, size], area, 20, 44);
  assert.ok(grid[2].y > grid[0].y);
  assert.equal(grid[2].x + grid[2].w / 2, area.x + area.w / 2);
});

test('mixed sizes stay in bounds and separate, including icon and title space', () => {
  for (const area of [wide, { x: 0, y: 80, w: 760, h: 1210 }]) {
    for (let n = 2; n <= 30; n++) {
      const sizes = Array.from({ length: n }, (_, i) =>
        ({ w: 180 + (i * 349) % 1900, h: 140 + (i * 97) % 920 }));
      const grid = arrange(sizes, area, 20, 44);
      assert.equal(grid.length, n);
      for (const [i, r] of grid.entries()) {
        const s = sizes[i];
        assert.ok(r.w > 0 && r.h > 0 && r.w <= s.w && r.h <= s.h);
        assert.ok(Math.abs(r.w / r.h - s.w / s.h) < 1e-6);
        assert.ok(r.x >= area.x - 1e-6 && r.y >= area.y - 1e-6);
        assert.ok(r.x + r.w <= area.x + area.w + 1e-6);
        assert.ok(r.y + r.h + 44 <= area.y + area.h + 1e-6);
        for (const p of grid.slice(0, i)) {
          const dx = Math.abs((r.x + r.w / 2) - (p.x + p.w / 2));
          assert.ok(dx >= r.labelWidth || r.y >= p.y + p.h + 44);
        }
      }
    }
  }
});

const { updateOrders, orderedWindows } = vm.runInNewContext(source + '\n({ updateOrders, orderedWindows })');

test('focus changes leave the grid stable without changing keyboard focus order', () => {
  const first = updateOrders({}, { 2: ['a', 'b'] });
  const next = updateOrders(first, { 2: ['b', 'a'] });
  const recent = [{ address: 'b' }, { address: 'a' }];
  const grid = orderedWindows(next[2], recent);
  assert.equal(grid.indexOf(recent[0]), 1);
  assert.equal(recent[0].address, 'b');
  assert.equal(grid[0], recent[1]);
});

test('append arrivals, close gaps and forget removed workspaces', () => {
  const first = updateOrders({}, { 1: ['a', 'b', 'c'], 2: ['d'], 3: ['e'] });
  const next = updateOrders(first, { 1: ['f', 'c', 'a'], 2: ['b', 'd'] });
  assert.deepEqual([...next[1]], ['a', 'c', 'f']);
  assert.deepEqual([...next[2]], ['d', 'b']);
  assert.equal(next[3], undefined);
  const back = updateOrders(next, { 1: ['b', 'a', 'f', 'c'], 2: [] });
  assert.deepEqual([...back[1]], ['a', 'c', 'f', 'b']);
  assert.equal(back[2].length, 0);
});

test('temporarily missing previews and late membership updates keep live windows visible', () => {
  const windows = [{ address: 'new' }, { address: 'b' }];
  assert.deepEqual(orderedWindows(['a', 'b'], windows), [windows[1], windows[0]]);
});

test('position follows horizontal movement, independent of focus and small vertical offsets', () => {
  const a = { w: 1100, h: 800, address: 'a', cx: 610, cy: 500 };
  const b = { w: 980, h: 850, address: 'b', cx: 980, cy: 490 };
  for (const items of [[a, b], [b, a]]) {
    const grid = layout(items, wide, 20, 44, true);
    assert.equal(grid.items[0], a);
    assert.ok(grid.rects[0].x < grid.rects[1].x);
    assert.ok(Math.abs(grid.rects[0].w / grid.rects[0].h - a.w / a.h) < 1e-6);
  }
  a.cx = 1230;
  assert.equal(layout([a, b], wide, 20, 44, true).items[0], b);
  assert.equal(layout([a, b], wide, 20, 44, false).items[0], a);
});

test('position sorts rows, portrait monitors and identical centres deterministically', () => {
  const item = (address, cx, cy) => ({ ...size, address, cx, cy });
  const windows = [item('d', 450, 80), item('c', 450, 80), item('b', 10, -10), item('a', -500, 0)];
  const grid = layout(windows, { ...wide, w: 1000 }, 20, 44, true);
  assert.equal(grid.items.map(t => t.address).join(''), 'abcd');
  const portrait = layout(windows.slice(2), { ...wide, w: 680, h: 1492 }, 20, 44, true);
  assert.equal(portrait.items[0].address, 'b');
});
