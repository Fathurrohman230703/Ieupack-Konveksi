"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  Factory,
  Layers3,
  Package,
  PackageCheck,
  RefreshCw,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { OrderWithRelations } from "@/types";
import { getOrders } from "@/lib/services/orderService";
import { getShipments } from "@/lib/services/shipmentService";
import { getBrands } from "@/lib/services/brandService";
import { getProducts } from "@/lib/services/productService";

// =====================================================
// CONSTANTS & HELPERS
// =====================================================

type StatusItem = {
  label: string;
  color: string;
  background: string;
  icon: LucideIcon;
};

const STATUS_CONFIG: Record<string, StatusItem> = {
  menunggu: {
    label: "Menunggu",
    color: "bg-muted-foreground/60",
    background: "bg-muted text-muted-foreground",
    icon: ClipboardList,
  },
  produksi: {
    label: "Produksi",
    color: "bg-blue-500",
    background: "bg-blue-500/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    icon: Factory,
  },
  pengiriman: {
    label: "Pengiriman",
    color: "bg-indigo-500",
    background: "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400",
    icon: Truck,
  },
  selesai: {
    label: "Selesai",
    color: "bg-emerald-500",
    background: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
    icon: CheckCircle2,
  },
};

const STATUS_ORDER = ["menunggu", "produksi", "pengiriman", "selesai"];

function rupiah(value: number) {
  return `Rp ${(value || 0).toLocaleString("id-ID")}`;
}

function numberFormat(value: number) {
  return (value || 0).toLocaleString("id-ID");
}

// Tanggal "yyyy-mm-dd" dibaca sebagai tanggal lokal (aman dari geser zona waktu)
function formatDate(value?: string | null) {
  if (!value) return "-";
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Hanya dipanggil di useEffect (bukan saat render)
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function daysUntil(date: string | null | undefined, today: string | null) {
  if (!date || !today) return null;
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}

function getStatus(status?: string): StatusItem {
  const key = (status || "menunggu").toLowerCase();
  return (
    STATUS_CONFIG[key] || {
      label: status || "Menunggu",
      color: "bg-muted-foreground/60",
      background: "bg-muted text-muted-foreground",
      icon: ClipboardList,
    }
  );
}

function getRemaining(order: OrderWithRelations) {
  return Math.max(
    (Number(order.qty) || 0) - (Number(order.qty_terkirim) || 0),
    0,
  );
}

function getProgress(order: OrderWithRelations) {
  const total = Number(order.qty) || 0;
  if (total <= 0) return 0;
  return Math.min(
    Math.round(((Number(order.qty_terkirim) || 0) / total) * 100),
    100,
  );
}

// =====================================================
// SMALL COMPONENTS
// =====================================================

function SectionCard({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="mb-5 flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-card-foreground">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyState({
  icon: Icon = ClipboardList,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center px-4 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon size={22} />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status?: string }) {
  const config = getStatus(status);
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${config.background}`}
    >
      {config.label}
    </span>
  );
}

// =====================================================
// REVENUE CARD
// =====================================================

function RevenueCard({
  value,
  visible,
  onToggle,
}: {
  value: number;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative flex min-h-[112px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-800 p-3 text-neutral-50 shadow-sm dark:from-card dark:via-card dark:to-neutral-800/80 sm:min-h-[145px] sm:p-5">
      <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/10 blur-2xl" />

      <div className="relative flex min-w-0 items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-neutral-300 sm:text-sm">
          <Wallet size={15} className="shrink-0 sm:hidden" />
          <Wallet size={17} className="hidden shrink-0 sm:block" />
          <span className="truncate">Pemasukan</span>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "Sembunyikan pemasukan" : "Tampilkan pemasukan"}
          className="shrink-0 rounded-lg p-1.5 text-neutral-300 transition hover:bg-white/10 hover:text-white sm:p-2"
        >
          {visible ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
      </div>

      <div className="relative mt-3 min-w-0">
        <p className="truncate text-sm font-bold tabular-nums tracking-tight sm:text-xl lg:text-2xl">
          {visible ? rupiah(value) : "Rp ••••••••"}
        </p>
        <p className="mt-1 hidden text-[11px] text-neutral-400 sm:block">
          Akumulasi nilai pesanan
        </p>
      </div>
    </div>
  );
}

// =====================================================
// METRIC CARD
// =====================================================

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <div className="flex min-h-[112px] min-w-0 flex-col justify-between rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-sm sm:min-h-[145px] sm:p-5">
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <p className="min-w-0 truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
          {title}
        </p>
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${iconClass}`}
        >
          <Icon size={16} className="sm:hidden" />
          <Icon size={18} className="hidden sm:block" />
        </div>
      </div>

      <div className="mt-3 min-w-0">
        <p className="truncate text-sm font-bold tabular-nums text-card-foreground sm:text-xl lg:text-2xl">
          {value}
        </p>
        <p className="mt-1 hidden truncate text-[11px] text-muted-foreground sm:block">
          {description}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// STATISTICS CHART
// =====================================================

function StatisticsCard({ orders }: { orders: OrderWithRelations[] }) {
  const brandStats = useMemo(() => {
    const result: Record<
      string,
      { name: string; total: number; shipped: number }
    > = {};

    orders.forEach((order) => {
      const name = order.brand?.nama_brand || "Tanpa Brand";
      if (!result[name]) result[name] = { name, total: 0, shipped: 0 };
      result[name].total += Number(order.qty) || 0;
      result[name].shipped += Number(order.qty_terkirim) || 0;
    });

    return Object.values(result)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [orders]);

  const maxValue = Math.max(1, ...brandStats.map((item) => item.total));
  const totalOrdered = orders.reduce((sum, o) => sum + (Number(o.qty) || 0), 0);
  const totalShipped = orders.reduce(
    (sum, o) => sum + (Number(o.qty_terkirim) || 0),
    0,
  );

  if (orders.length === 0) {
    return (
      <SectionCard
        title="Statistik Pesanan"
        subtitle="Perbandingan kuantitas pesanan dan pengiriman per brand"
      >
        <EmptyState
          icon={Activity}
          title="Belum ada data statistik"
          description="Grafik akan muncul setelah terdapat data pesanan."
        />
      </SectionCard>
    );
  }

  const chartTop = 18;
  const chartHeight = 145;
  const chartBottom = chartTop + chartHeight;
  const groupWidth = 550 / Math.max(brandStats.length, 1);

  return (
    <SectionCard
      title="Statistik Pesanan"
      subtitle="Perbandingan kuantitas pesanan dan pengiriman per brand"
    >
      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500 dark:bg-indigo-400" />
            Total Qty Pesanan
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
            Qty Terkirim
          </div>
        </div>

        <div className="w-full min-w-0">
          <svg
            viewBox="0 0 600 225"
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label="Grafik perbandingan total kuantitas pesanan dan kuantitas terkirim per brand"
          >
            {[0, 1, 2, 3, 4].map((line) => {
              const y = chartTop + (chartHeight / 4) * line;
              return (
                <g key={line}>
                  <line
                    x1="38"
                    y1={y}
                    x2="590"
                    y2={y}
                    className="stroke-border"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                  <text
                    x="29"
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    className="fill-muted-foreground"
                  >
                    {numberFormat(Math.round(maxValue * (1 - line / 4)))}
                  </text>
                </g>
              );
            })}

            {brandStats.map((item, index) => {
              const center = 38 + groupWidth * index + groupWidth / 2;
              const barWidth = Math.min(25, groupWidth * 0.25);
              const totalHeight = (item.total / maxValue) * chartHeight;
              const shippedHeight = (item.shipped / maxValue) * chartHeight;

              return (
                <g key={item.name}>
                  <rect
                    x={center - barWidth - 3}
                    y={chartBottom - totalHeight}
                    width={barWidth}
                    height={totalHeight}
                    rx="5"
                    className="fill-indigo-500 transition-opacity hover:opacity-75 dark:fill-indigo-400"
                  >
                    <title>{`${item.name} - Total pesanan: ${numberFormat(item.total)} pcs`}</title>
                  </rect>

                  <rect
                    x={center + 3}
                    y={chartBottom - shippedHeight}
                    width={barWidth}
                    height={shippedHeight}
                    rx="5"
                    className="fill-emerald-500 transition-opacity hover:opacity-75 dark:fill-emerald-400"
                  >
                    <title>{`${item.name} - Qty terkirim: ${numberFormat(item.shipped)} pcs`}</title>
                  </rect>

                  <text
                    x={center}
                    y="190"
                    textAnchor="middle"
                    fontSize="11"
                    className="fill-muted-foreground"
                  >
                    {item.name.length > 10
                      ? `${item.name.slice(0, 9)}…`
                      : item.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-4">
          <div className="min-w-0 rounded-xl border border-border/60 bg-muted/50 p-3">
            <p className="text-[11px] text-muted-foreground">Total Qty Pesanan</p>
            <p className="mt-1 truncate text-lg font-bold tabular-nums text-foreground">
              {numberFormat(totalOrdered)}
              <span className="ml-1 text-xs font-medium text-muted-foreground">
                pcs
              </span>
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Total Qty Terkirim</p>
            <p className="mt-1 truncate text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {numberFormat(totalShipped)}
              <span className="ml-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                pcs
              </span>
            </p>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-muted-foreground">
          Grafik menampilkan maksimal 5 brand dengan pesanan terbesar. Total di
          atas mencakup seluruh pesanan.
        </p>
      </div>
    </SectionCard>
  );
}

// =====================================================
// PRODUCTION FLOW
// =====================================================

function ProductionCard({ orders }: { orders: OrderWithRelations[] }) {
  const statusCounts = STATUS_ORDER.map((key) => ({
    key,
    count: orders.filter((o) => (o.status || "menunggu").toLowerCase() === key)
      .length,
    ...STATUS_CONFIG[key],
  }));

  return (
    <SectionCard
      title="Alur Produksi"
      subtitle="Distribusi status seluruh pesanan"
    >
      {orders.length === 0 ? (
        <EmptyState
          icon={Factory}
          title="Belum ada aktivitas"
          description="Status produksi akan muncul setelah pesanan dibuat."
        />
      ) : (
        <div className="space-y-4">
          {statusCounts.map((item) => {
            const percentage = (item.count / orders.length) * 100;
            const Icon = item.icon;

            return (
              <div key={item.key}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.background}`}
                    >
                      <Icon size={15} />
                    </div>
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      {item.label}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-foreground">
                    {item.count}
                  </span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

// =====================================================
// DEADLINE CARD
// =====================================================

function DeadlineCard({
  orders,
  today,
}: {
  orders: OrderWithRelations[];
  today: string | null;
}) {
  const upcoming = orders
    .filter(
      (o) =>
        o.status !== "Selesai" && getRemaining(o) > 0 && o.tanggal_deadline,
    )
    .sort((a, b) => a.tanggal_deadline!.localeCompare(b.tanggal_deadline!))
    .slice(0, 3);

  return (
    <SectionCard
      title="Deadline Pesanan"
      subtitle="Pesanan aktif dengan tenggat terdekat"
    >
      {upcoming.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Tidak ada deadline aktif"
          description="Belum ada pesanan aktif yang memiliki deadline dan sisa produksi."
        />
      ) : (
        <div className="space-y-4">
          {upcoming.map((order) => {
            const days = daysUntil(order.tanggal_deadline, today);
            const isLate = days !== null && days < 0;
            const isUrgent = days !== null && days <= 3;

            return (
              <div
                key={order.id}
                className="flex min-w-0 items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {order.no_pesanan}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {order.brand?.nama_brand || "Tanpa Brand"}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Deadline: {formatDate(order.tanggal_deadline)}
                  </p>
                </div>

                <div
                  className={`shrink-0 rounded-lg px-2.5 py-2 text-center ${
                    isLate
                      ? "bg-rose-500/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                      : isUrgent
                        ? "bg-blue-500/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  <p className="text-xs font-bold">
                    {days === null
                      ? "-"
                      : isLate
                        ? `${Math.abs(days)} hari`
                        : days === 0
                          ? "Hari ini"
                          : `${days} hari`}
                  </p>
                  <p className="mt-0.5 text-[9px]">
                    {isLate ? "Terlambat" : "Tersisa"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

// =====================================================
// RECENT ORDER CARD
// =====================================================

function OrderCard({ order }: { order: OrderWithRelations }) {
  const progress = getProgress(order);
  const remaining = getRemaining(order);

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4 transition hover:border-foreground/20 hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground">
          {order.brand?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={order.brand.logo_url}
              alt={order.brand.nama_brand || "Brand"}
              className="h-full w-full bg-white object-cover"
            />
          ) : (
            <Package size={18} />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-bold text-foreground">
              {order.no_pesanan}
            </p>
            <StatusBadge status={order.status} />
          </div>

          <p className="mt-1 truncate text-xs text-muted-foreground">
            {order.brand?.nama_brand || "Tanpa Brand"}
            {order.product?.nama_model ? ` · ${order.product.nama_model}` : ""}
          </p>

          <p className="mt-1 text-[11px] text-muted-foreground">
            {formatDate(order.tanggal_pesan)}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-4 sm:w-52 sm:shrink-0">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between gap-2 text-[10px]">
            <span className="text-muted-foreground">Progres pengiriman</span>
            <span className="font-semibold text-foreground">{progress}%</span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-1.5 text-[10px] tabular-nums text-muted-foreground">
            Sisa {numberFormat(remaining)} dari{" "}
            {numberFormat(Number(order.qty) || 0)} pcs
          </p>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// MAIN DASHBOARD
// =====================================================

export default function DashboardPage() {
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [shippedTotal, setShippedTotal] = useState(0);
  const [brandCount, setBrandCount] = useState(0);
  const [productCount, setProductCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showRevenue, setShowRevenue] = useState(false);
  const [today, setToday] = useState<string | null>(null);

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      const [orderData, shipmentData, brandData, productData] =
        await Promise.all([
          getOrders(),
          getShipments(),
          getBrands(),
          getProducts(),
        ]);

      setOrders(orderData);
      setShippedTotal(
        shipmentData.reduce((sum, s) => sum + (Number(s.qty_kirim) || 0), 0),
      );
      setBrandCount(brandData.length);
      setProductCount(productData.length);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(
        err instanceof Error ? err.message : "Gagal mengambil data dashboard.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setToday(todayIso());
    loadDashboard();
  }, [loadDashboard]);

  const totalOrderQty = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.qty) || 0), 0),
    [orders],
  );

  // Sisa produksi hanya dari pesanan aktif. Pesanan Selesai dianggap tuntas (sisa = 0).
  const remainingTotal = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "Selesai")
        .reduce((sum, o) => sum + Math.max(o.qty - o.qty_terkirim, 0), 0),
    [orders],
  );

  const revenueTotal = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total_harga) || 0), 0),
    [orders],
  );

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            b.tanggal_pesan.localeCompare(a.tanggal_pesan) ||
            b.created_at.localeCompare(a.created_at),
        )
        .slice(0, 3),
    [orders],
  );

  // ---------- Loading ----------
  if (loading) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-[1600px]">
        <div className="mb-7">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-muted/70" />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-[112px] animate-pulse rounded-2xl border border-border bg-card sm:h-[145px]"
            />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-[350px] animate-pulse rounded-2xl border border-border bg-card lg:col-span-7" />
          <div className="h-[350px] animate-pulse rounded-2xl border border-border bg-card lg:col-span-5" />
        </div>
      </div>
    );
  }

  // ---------- Error ----------
  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center text-card-foreground shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle size={23} />
          </div>
          <h2 className="font-bold text-foreground">Gagal Memuat Dashboard</h2>
          <p className="mt-2 break-words text-sm text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <RefreshCw size={15} />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  // ---------- UI ----------
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1600px] px-4">
      {/* Header */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Layers3 size={18} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Dashboard
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Ringkasan aktivitas IEUPACK Convection Management System
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-muted disabled:opacity-60"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Memuat…" : "Refresh Data"}
        </button>
      </div>

      {/* 4 metrik utama */}
      <div className="grid w-full min-w-0 grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <RevenueCard
          value={revenueTotal}
          visible={showRevenue}
          onToggle={() => setShowRevenue((v) => !v)}
        />

        <MetricCard
          title="Total Pesanan"
          value={`${numberFormat(totalOrderQty)} pcs`}
          description={`${numberFormat(orders.length)} pesanan tercatat`}
          icon={ClipboardList}
          iconClass="bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
        />

        <MetricCard
          title="Pesanan Terkirim"
          value={`${numberFormat(shippedTotal)} pcs`}
          description="Total kuantitas yang dikirim"
          icon={Truck}
          iconClass="bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
        />

        <MetricCard
          title="Sisa Produksi"
          value={`${numberFormat(remainingTotal)} pcs`}
          description="Dari pesanan yang belum selesai"
          icon={PackageCheck}
          iconClass="bg-blue-500/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
        />
      </div>

      {/* Info tambahan */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Layers3 size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Total Brand</p>
            <p className="text-base font-bold tabular-nums text-card-foreground">
              {numberFormat(brandCount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
            <Package size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Model Tas</p>
            <p className="text-base font-bold tabular-nums text-card-foreground">
              {numberFormat(productCount)}
            </p>
          </div>
        </div>
      </div>

      {/* Statistik + produksi + deadline */}
      <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <StatisticsCard orders={orders} />
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-5">
          <ProductionCard orders={orders} />
          <DeadlineCard orders={orders} today={today} />
        </div>
      </div>

      {/* Pesanan terbaru */}
      <div className="mt-5 min-w-0">
        <SectionCard
          title="Pesanan Terbaru"
          subtitle="Tiga pesanan terakhir yang tercatat"
          action={
            <Link
              href="/orders"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-foreground transition hover:text-muted-foreground"
            >
              Lihat Semua
              <ArrowRight size={14} />
            </Link>
          }
        >
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Belum ada pesanan"
              description="Pesanan yang dibuat akan ditampilkan di bagian ini."
            />
          ) : (
            <div className="min-w-0 space-y-3">
              {recentOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Footer */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5">
        <p className="text-[11px] text-muted-foreground">
          © 2026 IEUPACK Convection Management System
        </p>
        <p className="text-[11px] text-muted-foreground">Dashboard Overview</p>
      </div>
    </div>
  );
}
