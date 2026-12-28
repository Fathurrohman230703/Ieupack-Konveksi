export type PeriodMode = "semua" | "mingguan" | "bulanan" | "tahunan";

export interface PeriodState {
  mode: PeriodMode;
  weekStart: string; // yyyy-mm-dd (Senin)
  month: number; // 0-11
  year: number;
}

export const MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseIso(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Hanya panggil dari event handler / useEffect, bukan saat render */
export const todayIso = () => toIso(new Date());

export function addDays(iso: string, n: number) {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

export function startOfWeek(iso: string) {
  const d = parseIso(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toIso(d);
}

export function formatShort(iso: string | null) {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS_SHORT[Number(m) - 1]} ${y}`;
}

/** Rentang [awal, akhir] inklusif, atau null untuk "semua" */
export function getRange(p: PeriodState): [string, string] | null {
  switch (p.mode) {
    case "mingguan":
      return p.weekStart ? [p.weekStart, addDays(p.weekStart, 6)] : null;
    case "bulanan":
      return p.year
        ? [`${p.year}-${pad(p.month + 1)}-01`, toIso(new Date(p.year, p.month + 1, 0))]
        : null;
    case "tahunan":
      return p.year ? [`${p.year}-01-01`, `${p.year}-12-31`] : null;
    default:
      return null;
  }
}