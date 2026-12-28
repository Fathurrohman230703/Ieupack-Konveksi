"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  History,
  Layers,
  Loader2,
  Wallet,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import type { CompletedOrder } from "@/types";
import { getCompletedOrders } from "@/lib/services/orderService";
import {
  MONTHS_LONG,
  addDays,
  formatShort,
  getRange,
  parseIso,
  startOfWeek,
  todayIso,
  type PeriodMode,
  type PeriodState,
} from "@/lib/period";

/* ---------- Helper ---------- */

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
const fmt = (n: number) => n.toLocaleString("id-ID");
const MASK = "Rp ••••••••";
const PAGE_SIZE = 20;

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const MODES: { value: PeriodMode; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "mingguan", label: "Mingguan" },
  { value: "bulanan", label: "Bulanan" },
  { value: "tahunan", label: "Tahunan" },
];

const selectCls =
  "rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ring focus:ring-3 focus:ring-ring/50 dark:bg-input/30 [&>option]:bg-popover [&>option]:text-popover-foreground";

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted dark:border-input dark:bg-input/30 dark:hover:bg-input/50";

/* ---------- Komponen kecil ---------- */

function BrandMark({ brand }: { brand: CompletedOrder["brand"] }) {
  if (brand?.logo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={brand.logo_url}
        alt={brand.nama_brand}
        className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain ring-1 ring-border"
      />
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[11px] font-semibold text-muted-foreground">
      {brand ? initials(brand.nama_brand) : "–"}
    </span>
  );
}

function HistoryRow({ o, show }: { o: CompletedOrder; show: boolean }) {
  const nominal = show ? rupiah(o.total_harga) : MASK;
  const brandName = o.brand?.nama_brand ?? "Tanpa brand";
  const model = o.product?.nama_model ?? "-";

  return (
    <li className="px-4 py-4 sm:px-6">
      {/* Mobile & tablet: kartu vertikal */}
      <div className="min-w-0 xl:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{o.no_pesanan}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Selesai {formatShort(o.tanggal_selesai)}
            </p>
          </div>
          <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{nominal}</p>
        </div>

        <div className="mt-3 flex min-w-0 items-center gap-2.5">
          <BrandMark brand={o.brand} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{brandName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {model} · <span className="tabular-nums">{fmt(o.qty)} pcs</span>
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Order pertama: <span className="text-foreground">{formatShort(o.tanggal_pesan)}</span>
        </p>
      </div>

      {/* Desktop lebar: satu baris 6 kolom */}
      <div className="hidden min-w-0 grid-cols-12 items-center gap-4 xl:grid">
        <p className="col-span-2 truncate text-sm font-semibold text-foreground">{o.no_pesanan}</p>

        <div className="col-span-2 flex min-w-0 items-center gap-2.5">
          <BrandMark brand={o.brand} />
          <p className="truncate text-sm font-medium text-foreground">{brandName}</p>
        </div>

        <div className="col-span-2 min-w-0">
          <p className="truncate text-sm text-foreground">{model}</p>
          <p className="text-xs tabular-nums text-muted-foreground">{fmt(o.qty)} pcs</p>
        </div>

        <p className="col-span-2 text-sm text-muted-foreground">{formatShort(o.tanggal_pesan)}</p>
        <p className="col-span-2 text-sm text-muted-foreground">{formatShort(o.tanggal_selesai)}</p>
        <p className="col-span-2 text-right text-sm font-semibold tabular-nums text-foreground">
          {nominal}
        </p>
      </div>
    </li>
  );
}

/* ---------- Halaman ---------- */

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<CompletedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRevenue, setShowRevenue] = useState(true);
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Tanggal diisi di useEffect agar aman dari error `new Date()` saat render
  const [period, setPeriod] = useState<PeriodState>({
    mode: "semua",
    weekStart: "",
    month: 0,
    year: 0,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrders(await getCompletedOrders());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat riwayat pesanan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = todayIso();
    const d = parseIso(t);
    setPeriod((p) => ({ ...p, weekStart: startOfWeek(t), month: d.getMonth(), year: d.getFullYear() }));
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [period]);

  const range = useMemo(() => getRange(period), [period]);

  const filtered = useMemo(() => {
    if (!range) return orders;
    const [start, end] = range;
    return orders.filter(
      (o) => o.tanggal_selesai && o.tanggal_selesai >= start && o.tanggal_selesai <= end
    );
  }, [orders, range]);

  const totals = useMemo(
    () => ({
      revenue: filtered.reduce((s, o) => s + o.total_harga, 0),
      count: filtered.length,
      pcs: filtered.reduce((s, o) => s + o.qty, 0),
    }),
    [filtered]
  );

  const years = useMemo(() => {
    const set = new Set<number>();
    orders.forEach((o) => o.tanggal_selesai && set.add(Number(o.tanggal_selesai.slice(0, 4))));
    if (period.year) set.add(period.year);
    return [...set].sort((a, b) => b - a);
  }, [orders, period.year]);

  const periodLabel = useMemo(() => {
    if (period.mode === "mingguan" && range) return `${formatShort(range[0])} – ${formatShort(range[1])}`;
    if (period.mode === "bulanan") return `${MONTHS_LONG[period.month]} ${period.year}`;
    if (period.mode === "tahunan") return `Tahun ${period.year}`;
    return "Semua periode";
  }, [period, range]);

  const shiftWeek = (n: number) =>
    setPeriod((p) => ({ ...p, weekStart: addDays(p.weekStart, 7 * n) }));
  const thisWeek = () => setPeriod((p) => ({ ...p, weekStart: startOfWeek(todayIso()) }));

  const shown = filtered.slice(0, visible);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 lg:space-y-6 p-5">
      <PageHeader
        title="Riwayat Selesai & Pemasukan"
        description="Pesanan yang sudah selesai beserta pemasukannya, bisa direkap per periode."
        action={
          <Link
            href="/orders"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted dark:border-input dark:bg-input/30 dark:hover:bg-input/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Pesanan Aktif
          </Link>
        }
      />

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive dark:border-destructive/40 dark:bg-destructive/15">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="min-w-0 flex-1 break-words">{error}</p>
          <button onClick={fetchData} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      )}

      {/* Filter periode */}
      <section className="min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1 lg:w-auto">
            {MODES.map((m) => {
              const active = period.mode === m.value;
              return (
                <button
                  key={m.value}
                  onClick={() => setPeriod((p) => ({ ...p, mode: m.value }))}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-card text-foreground shadow-sm dark:bg-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {period.mode === "mingguan" && (
              <>
                <button onClick={() => shiftWeek(-1)} className={iconBtn} aria-label="Minggu sebelumnya">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[190px] text-center text-sm font-medium tabular-nums text-foreground">
                  {periodLabel}
                </span>
                <button onClick={() => shiftWeek(1)} className={iconBtn} aria-label="Minggu berikutnya">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  onClick={thisWeek}
                  className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted dark:border-input dark:bg-input/30"
                >
                  Minggu ini
                </button>
              </>
            )}

            {period.mode === "bulanan" && (
              <>
                <select
                  className={selectCls}
                  value={period.month}
                  onChange={(e) => setPeriod((p) => ({ ...p, month: Number(e.target.value) }))}
                  aria-label="Bulan"
                >
                  {MONTHS_LONG.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  className={selectCls}
                  value={period.year}
                  onChange={(e) => setPeriod((p) => ({ ...p, year: Number(e.target.value) }))}
                  aria-label="Tahun"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </>
            )}

            {period.mode === "tahunan" && (
              <select
                className={selectCls}
                value={period.year}
                onChange={(e) => setPeriod((p) => ({ ...p, year: Number(e.target.value) }))}
                aria-label="Tahun"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}

            {period.mode === "semua" && (
              <span className="text-sm text-muted-foreground">Menampilkan seluruh riwayat</span>
            )}
          </div>
        </div>
      </section>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        <div className="relative col-span-2 min-w-0 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-800 p-4 text-neutral-50 dark:from-card dark:via-card dark:to-neutral-800/80 sm:p-5 lg:col-span-1">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/5" />
          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-300">
              <Wallet className="h-4 w-4" />
              Total Pemasukan
            </div>
            <button
              onClick={() => setShowRevenue((v) => !v)}
              aria-label={showRevenue ? "Sembunyikan nominal" : "Tampilkan nominal"}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-neutral-100 transition-colors hover:bg-white/20"
            >
              {showRevenue ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <p className="relative mt-4 truncate text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">
            {loading ? "…" : showRevenue ? rupiah(totals.revenue) : MASK}
          </p>
          <p className="relative mt-1 truncate text-xs text-neutral-400">{periodLabel}</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">Pesanan Selesai</p>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-card-foreground">
            {loading ? "…" : fmt(totals.count)}
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">pada periode terpilih</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">Total Qty</p>
            <Layers className="h-4 w-4 shrink-0 text-muted-foreground" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-card-foreground">
            {loading ? "…" : fmt(totals.pcs)}
            <span className="ml-1 text-sm font-medium text-muted-foreground">pcs</span>
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">dari pesanan selesai</p>
        </div>
      </div>

      {/* Daftar riwayat */}
      <section className="min-w-0 rounded-2xl border border-border bg-card text-card-foreground">
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <h2 className="text-[15px] font-semibold text-card-foreground">Riwayat Pesanan Selesai</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {loading ? "Memuat data…" : `${fmt(filtered.length)} pesanan · ${periodLabel}`}
          </p>
        </div>

        {/* Header kolom (desktop lebar) */}
        <div className="hidden grid-cols-12 gap-4 border-y border-border bg-muted/50 px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground xl:grid">
          <span className="col-span-2">No. Pesanan</span>
          <span className="col-span-2">Brand</span>
          <span className="col-span-2">Model & Qty</span>
          <span className="col-span-2">Tgl. Order</span>
          <span className="col-span-2">Tgl. Selesai</span>
          <span className="col-span-2 text-right">Pemasukan</span>
        </div>

        {loading ? (
          <div className="border-t border-border py-14 text-center text-muted-foreground xl:border-t-0">
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
            <p className="mt-2 text-sm">Memuat riwayat…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="border-t border-border px-6 py-14 text-center xl:border-t-0">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <History className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-medium text-foreground">
              {orders.length === 0 ? "Belum ada pesanan selesai" : "Tidak ada pesanan di periode ini"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {orders.length === 0
                ? "Pesanan yang berstatus Selesai akan tampil di sini."
                : "Ubah periode untuk melihat riwayat lainnya."}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border border-t border-border xl:border-t-0">
              {shown.map((o) => (
                <HistoryRow key={o.id} o={o} show={showRevenue} />
              ))}
            </ul>

            {filtered.length > visible && (
              <div className="border-t border-border p-4 text-center">
                <button
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Tampilkan lebih banyak ({fmt(filtered.length - visible)} lagi)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}