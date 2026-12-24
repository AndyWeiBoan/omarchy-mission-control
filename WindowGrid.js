// Rectangles are local to one monitor, in the same order as panel.windows.
// Try every column count and keep the one showing the most preview area.
// Include the title bar in each input size and reserve space below for labels.
function arrange(sizes, area, gap, label) {
  const n = sizes.length;
  if (n < 2 || area.w <= 0 || area.h <= 0)
    return [];

  let best = [];
  let bestArea = 0;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cellW = (area.w - (cols - 1) * gap) / cols;
    const cellH = (area.h - (rows - 1) * gap) / rows - label;
    if (cellW <= 0 || cellH <= 0)
      continue;

    let score = 0;
    const rects = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols);
      const count = Math.min(cols, n - row * cols);
      const size = sizes[i];
      const scale = Math.min(1, cellW / size.w, cellH / size.h);
      const w = size.w * scale;
      const h = size.h * scale;
      // Centre incomplete rows, keeping the same pitch as full rows.
      const x = area.x + ((cols - count) / 2 + i % cols) * (cellW + gap);
      const y = area.y + row * (cellH + label + gap);
      rects.push({ x: x + (cellW - w) / 2, y: y + (cellH - h) / 2,
                   w: w, h: h, labelWidth: cellW });
      score += w * h;
    }
    if (score > bestArea) {
      bestArea = score;
      best = rects;
    }
  }
  return best;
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
