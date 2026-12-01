export function normalizeTitle(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function clampProgress(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function activityLabelForMetric(area: string, progress: number) {
  return `Updated ${area} progress to ${progress}%`;
}
