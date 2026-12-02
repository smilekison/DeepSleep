export function formatDateTime(value: string | null | undefined, fallback = 'Not recorded'): string {
  if (!value) return fallback;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleString() : fallback;
}

export function formatTime(value: string | null | undefined, fallback = 'Time unavailable'): string {
  if (!value) return fallback;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleTimeString() : fallback;
}
