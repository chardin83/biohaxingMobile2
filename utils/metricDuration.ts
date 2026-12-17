export function formatMetricDuration(value: number) {
  const total = Math.max(0, Math.round(value));
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)} h ${total % 60} min`;
}

export function formatDurationAxis(value: number) {
  const total = Math.round(value);
  return `${total < 0 ? '−' : ''}${Math.floor(Math.abs(total) / 60)}:${String(Math.abs(total) % 60).padStart(2, '0')}`;
}
