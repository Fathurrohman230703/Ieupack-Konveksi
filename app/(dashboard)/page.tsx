import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  CircleDollarSign,
  ClipboardList,
  Factory,
  PackageCheck,
  Plus,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

/* ============================================================
   DATA (placeholder statis, ganti dengan query Supabase)
   Semua angka di metric card & alur produksi dihitung dari
   satu sumber: ORDERS, sehingga selalu sinkron.
   ============================================================ */

type Stage = "pending" | "production" | "shipping" | "done";

interface DashboardOrder {
  id: string;
  createdAt: string; // ISO yyyy-mm-dd
  brand: string;
  model: string;
  qty: number;
  deadline: string; // ISO yyyy-mm-dd
  total: number; // Rupiah
  status: Stage;
}

const TODAY = "2026-12-04"; // tetap (bukan new Date) agar aman dari hydration mismatch

const ORDERS: DashboardOrder[] = [
  { id: "ORD-0128", createdAt: "2026-12-04", brand: "Nusa Craft", model: "Tote Bag Canvas", qty: 500, deadline: "2026-12-20", total: 17500000, status: "pending" },
  { id: "ORD-0127", createdAt: "2026-12-03", brand: "Kopi Senja", model: "Tas Ransel Daily", qty: 300, deadline: "2026-12-18", total: 33000000, status: "production" },
  { id: "ORD-0126", createdAt: "2026-12-02", brand: "Batik Laras", model: "Pouch Serut", qty: 1200, deadline: "2026-12-12", total: 21600000, status: "production" },
  { id: "ORD-0125", createdAt: "2026-12-01", brand: "Urban Pack", model: "Sling Bag Pro", qty: 250, deadline: "2026-12-09", total: 28750000, status: "shipping" },
  { id: "ORD-0124", createdAt: "2026-11-29", brand: "Hijau Daun", model: "Goodie Bag Spunbond", qty: 2000, deadline: "2026-12-07", total: 24000000, status: "shipping" },
  { id: "ORD-0123", createdAt: "2026-11-27", brand: "Lumbung Rasa", model: "Tote Bag Kanvas Premium", qty: 800, deadline: "2026-12-08", total: 36000000, status: "production" },
  { id: "ORD-0122", createdAt: "2026-11-25", brand: "Ruang Tenun", model: "Tas Laptop Slim", qty: 150, deadline: "2026-12-15", total: 19500000, status: "pending" },
  { id: "ORD-0121", createdAt: "2026-11-22", brand: "Nusa Craft", model: "Pouch Multifungsi", qty: 600, deadline: "2026-12-05", total: 12000000, status: "shipping" },
  { id: "ORD-0120", createdAt: "2026-11-20", brand: "Kopi Senja", model: "Tote Bag Merchandise", qty: 1000, deadline: "2026-11-30", total: 22000000, status: "done" },
  { id: "ORD-0119", createdAt: "2026-11-18", brand: "Batik Laras", model: "Tas Tangan Batik", qty: 200, deadline: "2026-11-28", total: 16000000, status: "done" },
  { id: "ORD-0118", createdAt: "2026-11-15", brand: "Urban Pack", model: "Waist Bag Sport", qty: 350, deadline: "2026-11-26", total: 26250000, status: "done" },
  { id: "ORD-0117", createdAt: "2026-11-12", brand: "Hijau Daun", model: "Tas Belanja Lipat", qty: 1500, deadline: "2026-11-24", total: 18000000, status: "done" },
  { id: "ORD-0116", createdAt: "2026-11-10", brand: "Lumbung Rasa", model: "Drawstring Bag", qty: 900, deadline: "2026-11-22", total: 13500000, status: "done" },
  { id: "ORD-0115", createdAt: "2026-11-08", brand: "Ruang Tenun", model: "Tote Bag Polos", qty: 700, deadline: "2026-11-20", total: 14000000, status: "pending" },
  { id: "ORD-0114", createdAt: "2026-11-05", brand: "Nusa Craft", model: "Tas Ransel Kanvas", qty: 250, deadline: "2026-12-14", total: 27500000, status: "production" },
  { id: "ORD-0113", createdAt: "2026-11-03", brand: "Kopi Senja", model: "Apron & Pouch Set", qty: 400, deadline: "2026-11-18", total: 15200000, status: "pending" },
];

/* ============================================================
   HELPER
   ============================================================ */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const AVATAR_TONES = [
  "bg-slate-100 text-slate-700",
  "bg-indigo-50 text-indigo-700",
  "bg-emerald-50 text-emerald-700",
  "bg-amber-50 text-amber-700",
  "bg-sky-50 text-sky-700",
  "bg-rose-50 text-rose-700",
];

function avatarTone(name: string) {
  const sum = [...name].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

const STAGE_META: Record<
  Stage,
  { label: string; badge: string; dot: string; bar: string }
> = {
  pending: {
    label: "Menunggu",
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
    bar: "bg-amber-400",
  },
  production: {
    label: "Produksi",
    badge: "bg-blue-50 text-blue-700 ring-blue-600/20",
    dot: "bg-blue-500",
    bar: "bg-blue-500",
  },
  shipping: {
    label: "Pengiriman",
    badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
  },
  done: {
    label: "Selesai",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
};

const STAGE_ORDER: Stage[] = ["pending", "production", "shipping", "done"];

/* ============================================================
   TURUNAN DATA (satu sumber kebenaran)
   ============================================================ */

const countBy = (s: Stage) => ORDERS.filter((o) => o.status === s).length;

const COUNTS: Record<Stage, number> = {
  pending: countBy("pending"),
  production: countBy("production"),
  shipping: countBy("shipping"),
  done: countBy("done"),
};

const TOTAL_ORDERS = ORDERS.length;

const productionOrders = ORDERS.filter((o) => o.status === "production");
const nearestProduction = [...productionOrders].sort((a, b) =>
  a.deadline.localeCompare(b.deadline)
)[0];

// Pemasukan: semua pesanan yang sudah berjalan (di luar "Menunggu")
const REVENUE = ORDERS.filter((o) => o.status !== "pending").reduce(
  (sum, o) => sum + o.total,
  0
);

const RECENT_ORDERS = [...ORDERS]
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .slice(0, 6);

const UPCOMING = ORDERS.filter((o) => o.status !== "done")
  .sort((a, b) => a.deadline.localeCompare(b.deadline))
  .slice(0, 4)
  .map((o) => ({ ...o, daysLeft: daysBetween(TODAY, o.deadline) }));

/* ============================================================
   KOMPONEN
   ============================================================ */

interface Metric {
  label: string;
  value: string;
  icon: LucideIcon;
  iconTone: string;
  footer: React.ReactNode;
}

const METRICS: Metric[] = [
  {
    label: "Total Pesanan",
    value: TOTAL_ORDERS.toLocaleString("id-ID"),
    icon: ClipboardList,
    iconTone: "bg-slate-100 text-slate-700",
    footer: (
      <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
        <TrendingUp className="h-3.5 w-3.5" />
        +12%
        <span className="font-normal text-slate-500">dari bulan lalu</span>
      </span>
    ),
  },
  {
    label: "Dalam Produksi",
    value: COUNTS.production.toLocaleString("id-ID"),
    icon: Factory,
    iconTone: "bg-blue-50 text-blue-700",
    footer: (
      <span className="text-slate-500">
        Tenggat terdekat{" "}
        <span className="font-medium text-slate-700">
          {nearestProduction ? formatDate(nearestProduction.deadline) : "-"}
        </span>
      </span>
    ),
  },
  {
    label: "Terkirim / Siap Kirim",
    value: (COUNTS.shipping + COUNTS.done).toLocaleString("id-ID"),
    icon: PackageCheck,
    iconTone: "bg-violet-50 text-violet-700",
    footer: (
      <span className="text-slate-500">
        <span className="font-medium text-slate-700">{COUNTS.shipping}</span> pengiriman
        {" · "}
        <span className="font-medium text-slate-700">{COUNTS.done}</span> selesai
      </span>
    ),
  },
  {
    label: "Pemasukan",
    value: rupiah(REVENUE),
    icon: CircleDollarSign,
    iconTone: "bg-emerald-50 text-emerald-700",
    footer: (
      <span className="text-slate-500">
        Dari {TOTAL_ORDERS - COUNTS.pending} pesanan berjalan
      </span>
    ),
  },
];

function MetricCard({ label, value, icon: Icon, iconTone, footer }: Metric) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTone}`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 truncate text-[28px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
        {value}
      </p>
      <div className="mt-3 border-t border-slate-100 pt-3 text-xs">{footer}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: Stage }) {
  const { label, badge, dot } = STAGE_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function BrandAvatar({ name }: { name: string }) {
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${avatarTone(
        name
      )}`}
    >
      {initials(name)}
    </span>
  );
}

function DeadlineChip({ days }: { days: number }) {
  const tone =
    days < 0
      ? "text-rose-600"
      : days <= 3
      ? "text-amber-600"
      : "text-slate-500";
  const text =
    days < 0 ? `Terlambat ${Math.abs(days)} hari` : days === 0 ? "Hari ini" : `${days} hari lagi`;
  return <span className={`text-xs font-medium ${tone}`}>{text}</span>;
}

/* ============================================================
   HALAMAN
   ============================================================ */

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Dashboard"
        description="Pantau pesanan, produksi, dan pengiriman konveksi IEUPACK dalam satu tampilan."
        action={
          <Link
            href="/orders"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            Pesanan Baru
          </Link>
        }
      />

      {/* Metric cards */}
      <section
        aria-label="Ringkasan utama"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {METRICS.map((m) => (
          <MetricCard key={m.label} {...m} />
        ))}
      </section>

      {/* Konten utama */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Pesanan terbaru */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02] xl:col-span-2">
          <div className="flex items-center justify-between gap-4 px-6 py-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Pesanan Terbaru</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {RECENT_ORDERS.length} pesanan terakhir yang masuk
              </p>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              Lihat semua
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto border-t border-slate-200">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3 font-medium">No. Pesanan</th>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-4 py-3 font-medium">Model Tas</th>
                  <th className="px-4 py-3 text-right font-medium">Qty</th>
                  <th className="px-4 py-3 font-medium">Deadline</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RECENT_ORDERS.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{o.id}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <BrandAvatar name={o.brand} />
                        <span className="font-medium text-slate-700">{o.brand}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600">{o.model}</td>
                    <td className="px-4 py-4 text-right tabular-nums text-slate-700">
                      {o.qty.toLocaleString("id-ID")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {formatDate(o.deadline)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Alur produksi & tenggat */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
          <div className="px-6 py-5">
            <h2 className="text-base font-semibold text-slate-900">Alur Produksi & Tenggat</h2>
            <p className="mt-0.5 text-sm text-slate-500">Distribusi {TOTAL_ORDERS} pesanan per tahap</p>
          </div>

          <div className="space-y-5 border-t border-slate-200 px-6 py-5">
            {STAGE_ORDER.map((stage) => {
              const count = COUNTS[stage];
              const pct = Math.round((count / TOTAL_ORDERS) * 100);
              return (
                <div key={stage}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className={`h-2 w-2 rounded-full ${STAGE_META[stage].dot}`} />
                      {STAGE_META[stage].label}
                    </span>
                    <span className="tabular-nums text-slate-900">
                      <span className="font-semibold">{count}</span>
                      <span className="ml-1.5 text-xs text-slate-400">{pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${STAGE_META[stage].bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
              <span className="text-slate-500">Total pesanan</span>
              <span className="font-semibold tabular-nums text-slate-900">{TOTAL_ORDERS}</span>
            </div>
          </div>

          {/* Pengingat tenggat */}
          <div className="flex-1 border-t border-slate-200 bg-slate-50/60 px-6 py-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarClock className="h-4 w-4 text-slate-500" />
              Tenggat Terdekat
            </div>
            <ul className="space-y-2.5">
              {UPCOMING.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {o.id} · {o.brand}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(o.deadline)} · {STAGE_META[o.status].label}
                    </p>
                  </div>
                  <DeadlineChip days={o.daysLeft} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}