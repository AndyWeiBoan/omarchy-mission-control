// node --test tests/window-grid.cjs (no dependencies)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../WindowGrid.js'), 'utf8');
const arrange = vm.runInNewContext(source + '\narrange');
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
