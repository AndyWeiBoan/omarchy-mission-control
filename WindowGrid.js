// Pick a column count by maximising total preview area, without upscaling.
// Sizes include title bars. Reserve space below each preview for its label.
function layout(items, area, gap, label, byPosition) {
  const n = items.length;
  if (n < 2 || area.w <= 0 || area.h <= 0)
    return { items, rects: [] };

  let best = null;
  let bestArea = 0;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cellW = (area.w - (cols - 1) * gap) / cols;
    const cellH = (area.h - (rows - 1) * gap) / rows - label;
    if (cellW <= 0 || cellH <= 0)
      continue;
    let score = 0;
    for (const item of items) {
      const scale = Math.min(1, cellW / item.w, cellH / item.h);
      score += (item.w * scale) * (item.h * scale);
    }
    if (score > bestArea) {
      bestArea = score;
      best = { cols, cellW, cellH };
    }
  }
  if (!best)
    return { items, rects: [] };

  const { cols, cellW, cellH } = best;
  if (byPosition)
    items = positionOrder(items, cols);

  const rects = items.map((item, i) => {
    const row = Math.floor(i / cols);
    const count = Math.min(cols, n - row * cols);
    const scale = Math.min(1, cellW / item.w, cellH / item.h);
    const w = item.w * scale;
    const h = item.h * scale;
    // Centre incomplete rows at the same pitch as full rows.
    const x = area.x + ((cols - count) / 2 + i % cols) * (cellW + gap);
    const y = area.y + row * (cellH + label + gap);
    return { x: x + (cellW - w) / 2, y: y + (cellH - h) / 2,
             w, h, labelWidth: cellW };
  });
  return { items, rects };
}

// Partition by vertical centre, then read each row left to right. Break
// coincident centres by address so focus history cannot reorder them.
function positionOrder(items, cols) {
  const tie = (a, b) => a.address < b.address ? -1 : a.address > b.address ? 1 : 0;
  const sorted = items.slice().sort((a, b) => a.cy - b.cy || a.cx - b.cx || tie(a, b));
  const result = [];
  for (let i = 0; i < sorted.length; i += cols) {
    const row = sorted.slice(i, i + cols);
    row.sort((a, b) => a.cx - b.cx || a.cy - b.cy || tie(a, b));
    result.push(...row);
  }
  return result;
}

// Each workspace keeps its surviving windows in place, then appends arrivals.
function updateOrders(previous, members) {
  const next = {};
  for (const id of Object.keys(members)) {
    const arrivals = new Set(members[id]);
    const kept = (previous[id] || []).filter(address => arrivals.delete(address));
    next[id] = kept.concat(Array.from(arrivals));
  }
  return next;
}

// Use the latest window objects. A new window can arrive before its workspace
// list updates, so keep unranked windows visible at the end.
function orderedWindows(order, windows) {
  const rank = new Map(order.map((address, i) => [address, i]));
  const position = w => rank.has(w.address) ? rank.get(w.address) : order.length;
  return windows.slice().sort((a, b) => position(a) - position(b));
}
