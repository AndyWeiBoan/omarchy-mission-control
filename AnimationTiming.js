// Durations are milliseconds. Reject invalid fields independently and keep
// the original timing for anyone without a configuration entry.
function duration(value, fallback) {
  return Number.isInteger(value) && value >= 0 && value <= 10000 ? value : fallback;
}

function timing(entry) {
  const settings = entry || {};
  const open = duration(settings.openDuration, 231);
  const close = duration(settings.closeDuration, 278);
  const fade = duration(settings.fadeDuration, 160);
  // Overlap the last 60 ms of motion at most. Neither a short fade nor a
  // short close should cause the surface to disappear before both finish.
  const fadeDelay = close - Math.min(60, close, fade);
  return { open, close, fade, fadeDelay, hideDelay: fadeDelay + fade };
}
