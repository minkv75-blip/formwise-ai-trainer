/** "45 kg" figure without its unit: one decimal at most, Brazilian comma. */
export function kgNumber(value: number): string {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

/** Reads what people type: "42,5", "42.5 kg", " 42 ". Returns null when it is not a number. */
export function parseNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".").replace(/[^\d.]/g, "");
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Monday 00:00 of the week `date` is in. */
export function weekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "hoje", "ontem", "há 3 dias", then the date. */
export function daysAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()) / 86400000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  return then.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}

export function shortDate(iso: string): string {
  // A plain date ("2026-12-17") is a calendar day, not midnight UTC.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return date.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}

/** Index of the workout that comes after the most recently completed one. */
export function nextDayIndex(dayIds: string[], lastDayId: string | null | undefined): number {
  if (dayIds.length === 0) return 0;
  const last = lastDayId ? dayIds.indexOf(lastDayId) : -1;
  return last < 0 ? 0 : (last + 1) % dayIds.length;
}
