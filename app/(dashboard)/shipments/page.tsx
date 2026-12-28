"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import {
  SHIPMENT_STATUSES,
  type ShipmentStatus,
  type ShipmentWithOrder,
  type OrderWithRelations,
} from "@/types";
import {
  createShipment,
  deleteShipment,
  generateShipmentNumber,
  getShipments,
  updateShipment,
} from "@/lib/services/shipmentService";
import { getOrders } from "@/lib/services/orderService";

/* ---------- Helper ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function formatDate(iso: string | null) {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

// Hanya dipanggil dari event handler (bukan saat render)
function todayIso() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

const inputCls =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:bg-muted disabled:opacity-60 dark:bg-input/30 [&>option]:bg-popover [&>option]:text-popover-foreground";

const STATUS_META: Record<ShipmentStatus, { badge: string; dot: string }> = {
  Dikirim: {
    badge: "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-400 dark:ring-violet-400/25",
    dot: "bg-violet-500",
  },
  Diterima: {
    badge: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-400/25",
    dot: "bg-emerald-500",
  },
  Tertunda: {
    badge: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-400/25",
    dot: "bg-amber-500",
  },
};

interface FormState {
  no_pengiriman: string;
  order_id: string;
  qty_kirim: string;
  tanggal_kirim: string;
  ekspedisi: string;
  no_resi: string;
  status_kirim: ShipmentStatus;
  catatan: string;
}

const emptyForm = (): FormState => ({
  no_pengiriman: "",
  order_id: "",
  qty_kirim: "1",
  tanggal_kirim: "", // diisi saat modal dibuka
  ekspedisi: "",
  no_resi: "",
  status_kirim: "Dikirim",
  catatan: "",
});

/* ---------- Komponen kecil ---------- */

function StatusSelect({
  value,
  disabled,
  onChange,
}: {
  value: ShipmentStatus;
  disabled?: boolean;
  onChange: (s: ShipmentStatus) => void;
}) {
  const meta = STATUS_META[value];
  return (
    <div className="relative inline-block">
      <span
        className={`pointer-events-none absolute left-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full ${meta.dot}`}
      />
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as ShipmentStatus)}
        className={`cursor-pointer appearance-none rounded-full py-1 pl-6 pr-7 text-xs font-medium ring-1 ring-inset outline-none disabled:cursor-wait disabled:opacity-60 [&>option]:bg-popover [&>option]:text-popover-foreground ${meta.badge}`}
        aria-label="Ubah status kirim"
      >
        {SHIPMENT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-60" />
    </div>
  );
}

function BrandAvatar({ brand }: { brand: NonNullable<ShipmentWithOrder["order"]>["brand"] }) {
  if (!brand) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Truck className="h-4 w-4" />
      </span>
    );
  }
  return brand.logo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={brand.logo_url}
      alt={brand.nama_brand}
      className="h-8 w-8 shrink-0 rounded-lg border border-border bg-white object-contain"
    />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-[11px] font-semibold text-muted-foreground">
      {initials(brand.nama_brand)}
    </span>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold text-card-foreground">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Halaman ---------- */

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<ShipmentWithOrder[]>([]);
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"Semua" | ShipmentStatus>("Semua");
  const [query, setQuery] = useState("");

  // Modal form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShipmentWithOrder | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hapus & ubah status cepat
  const [deleteTarget, setDeleteTarget] = useState<ShipmentWithOrder | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const [s, o] = await Promise.all([getShipments(), getOrders()]);
      setShipments(s);
      setOrders(o);
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Gagal memuat data pengiriman.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ----- Turunan data ----- */

  // Total qty terkirim per pesanan (semua pengiriman)
  const shippedByOrder = useMemo(() => {
    const map: Record<string, number> = {};
    shipments.forEach((s) => {
      map[s.order_id] = (map[s.order_id] ?? 0) + s.qty_kirim;
    });
    return map;
  }, [shipments]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { Semua: shipments.length };
    SHIPMENT_STATUSES.forEach(
      (s) => (c[s] = shipments.filter((x) => x.status_kirim === s).length)
    );
    return c;
  }, [shipments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      if (statusFilter !== "Semua" && s.status_kirim !== statusFilter) return false;
      if (!q) return true;
      return [
        s.no_pengiriman,
        s.order?.no_pesanan,
        s.order?.brand?.nama_brand,
        s.ekspedisi,
        s.no_resi,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [shipments, statusFilter, query]);

  // Info pesanan terpilih di form
  const selectedOrder = orders.find((o) => o.id === form.order_id) ?? null;
  const shippedOthers = selectedOrder
    ? (shippedByOrder[selectedOrder.id] ?? 0) -
      (editing && editing.order_id === selectedOrder.id ? editing.qty_kirim : 0)
    : 0;
  const remaining = selectedOrder ? Math.max(0, selectedOrder.qty - shippedOthers) : 0;
  const qtyNum = Math.max(0, Math.floor(Number(form.qty_kirim) || 0));

  /* ----- Modal handlers ----- */

  const openCreate = async () => {
    setEditing(null);
    setForm({ ...emptyForm(), tanggal_kirim: todayIso() });
    setFormError(null);
    setModalOpen(true);
    try {
      const no = await generateShipmentNumber();
      setForm((f) => ({ ...f, no_pengiriman: no }));
    } catch {
      // nomor bisa diisi manual
    }
  };

  const openEdit = (s: ShipmentWithOrder) => {
    setEditing(s);
    setForm({
      no_pengiriman: s.no_pengiriman,
      order_id: s.order_id,
      qty_kirim: String(s.qty_kirim),
      tanggal_kirim: s.tanggal_kirim,
      ekspedisi: s.ekspedisi ?? "",
      no_resi: s.no_resi ?? "",
      status_kirim: s.status_kirim,
      catatan: s.catatan ?? "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const onPickOrder = (orderId: string) => {
    const o = orders.find((x) => x.id === orderId);
    const others = o ? shippedByOrder[o.id] ?? 0 : 0;
    const rest = o ? Math.max(0, o.qty - others) : 0;
    setForm((f) => ({
      ...f,
      order_id: orderId,
      // isi otomatis dengan sisa qty yang belum dikirim
      qty_kirim: o ? String(rest > 0 ? rest : 1) : f.qty_kirim,
    }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.no_pengiriman.trim()) return setFormError("Nomor pengiriman wajib diisi.");
    if (!form.order_id) return setFormError("Pilih pesanan terlebih dahulu.");
    if (qtyNum < 1) return setFormError("Qty kirim minimal 1.");
    if (selectedOrder && qtyNum > remaining) {
      return setFormError(
        `Qty kirim melebihi sisa pesanan (sisa ${remaining.toLocaleString("id-ID")} pcs).`
      );
    }
    if (!form.tanggal_kirim) return setFormError("Tanggal kirim wajib diisi.");

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        no_pengiriman: form.no_pengiriman.trim(),
        order_id: form.order_id,
        qty_kirim: qtyNum,
        tanggal_kirim: form.tanggal_kirim,
        ekspedisi: orNull(form.ekspedisi),
        no_resi: orNull(form.no_resi),
        status_kirim: form.status_kirim,
        catatan: orNull(form.catatan),
      };

      if (editing) await updateShipment(editing.id, payload);
      else await createShipment(payload);

      setModalOpen(false);
      await fetchData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan pengiriman.";
      setFormError(
        msg.includes("duplicate key")
          ? "Nomor pengiriman sudah dipakai. Ganti nomor lalu simpan lagi."
          : msg
      );
    } finally {
      setSaving(false);
    }
  };

  const onQuickStatus = async (s: ShipmentWithOrder, status: ShipmentStatus) => {
    if (status === s.status_kirim) return;
    setStatusBusyId(s.id);
    setShipments((prev) => prev.map((x) => (x.id === s.id ? { ...x, status_kirim: status } : x)));
    try {
      await updateShipment(s.id, { status_kirim: status });
    } catch (err) {
      setShipments((prev) =>
        prev.map((x) => (x.id === s.id ? { ...x, status_kirim: s.status_kirim } : x))
      );
      setPageError(err instanceof Error ? err.message : "Gagal mengubah status.");
    } finally {
      setStatusBusyId(null);
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteShipment(deleteTarget.id);
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Gagal menghapus pengiriman.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filterTabs: ("Semua" | ShipmentStatus)[] = ["Semua", ...SHIPMENT_STATUSES];

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-5 px-5">
      <PageHeader
        title="Pengiriman"
        description="Catat riwayat pengiriman pesanan, ekspedisi, dan nomor resi."
        action={
          <button
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Pengiriman Baru
          </button>
        }
      />

      {pageError && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive dark:border-destructive/40 dark:bg-destructive/15">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">{pageError}</p>
          <button onClick={fetchData} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        {/* Filter + pencarian */}
        <div className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {filterTabs.map((s) => {
              const active = statusFilter === s;
              return (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {s}
                  <span
                    className={`rounded-md px-1.5 text-xs tabular-nums ${
                      active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {counts[s] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pengiriman, pesanan, resi…"
              className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[960px] table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[140px]" />
              <col className="w-[260px]" />
              <col className="w-[150px]" />
              <col className="w-[170px]" />
              <col className="w-[130px]" />
              <col className="w-[80px]" />
            </colgroup>
            <thead>
              <tr className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">No. Pengiriman</th>
                <th className="px-4 py-3 font-medium">Pesanan & Brand</th>
                <th className="px-4 py-3 text-right font-medium">Qty Kirim</th>
                <th className="px-4 py-3 font-medium">Ekspedisi & Resi</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    <p className="mt-2 text-sm">Memuat data pengiriman…</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Truck className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-foreground">
                      {shipments.length === 0 ? "Belum ada pengiriman" : "Tidak ada hasil"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {shipments.length === 0
                        ? "Klik “Pengiriman Baru” untuk mencatat pengiriman pertama."
                        : "Coba ubah filter status atau kata kunci pencarian."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const totalQty = s.order?.qty;
                  const shipped = shippedByOrder[s.order_id] ?? 0;
                  return (
                    <tr key={s.id} className="align-top transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3.5">
                        <p className="truncate font-medium text-foreground">{s.no_pengiriman}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(s.tanggal_kirim)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <BrandAvatar brand={s.order?.brand ?? null} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {s.order?.no_pesanan ?? "-"}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {[s.order?.brand?.nama_brand, s.order?.product?.nama_model]
                                .filter(Boolean)
                                .join(" · ") || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <p className="font-semibold tabular-nums text-foreground">
                          {s.qty_kirim.toLocaleString("id-ID")} pcs
                        </p>
                        {totalQty != null && (
                          <p className="mt-0.5 whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                            terkirim {shipped.toLocaleString("id-ID")} /{" "}
                            {totalQty.toLocaleString("id-ID")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="truncate text-foreground">{s.ekspedisi ?? "-"}</p>
                        <p
                          className={`mt-0.5 truncate text-xs ${
                            s.no_resi ? "font-mono text-muted-foreground" : "text-muted-foreground/70"
                          }`}
                        >
                          {s.no_resi ?? "Tanpa resi"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusSelect
                          value={s.status_kirim}
                          disabled={statusBusyId === s.id}
                          onChange={(st) => onQuickStatus(s, st)}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => openEdit(s)}
                            title="Edit"
                            aria-label="Edit pengiriman"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(s)}
                            title="Hapus"
                            aria-label="Hapus pengiriman"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-destructive transition-colors hover:border-destructive/30 hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit */}
      {modalOpen && (
        <ModalShell
          title={editing ? "Edit Pengiriman" : "Pengiriman Baru"}
          onClose={closeModal}
        >
          <form onSubmit={onSubmit}>
            <div className="space-y-5 px-6 py-5">
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive dark:border-destructive/40 dark:bg-destructive/15">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    No. Pengiriman <span className="text-destructive">*</span>
                  </label>
                  <input
                    className={inputCls}
                    value={form.no_pengiriman}
                    onChange={(e) => setForm({ ...form, no_pengiriman: e.target.value })}
                    placeholder="SHP-0001"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Status Kirim
                  </label>
                  <select
                    className={inputCls}
                    value={form.status_kirim}
                    onChange={(e) =>
                      setForm({ ...form, status_kirim: e.target.value as ShipmentStatus })
                    }
                    disabled={saving}
                  >
                    {SHIPMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Pesanan <span className="text-destructive">*</span>
                </label>
                <select
                  className={inputCls}
                  value={form.order_id}
                  onChange={(e) => onPickOrder(e.target.value)}
                  disabled={saving}
                >
                  <option value="">— Pilih pesanan —</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.no_pesanan}
                      {o.brand ? ` · ${o.brand.nama_brand}` : ""}
                      {o.product ? ` · ${o.product.nama_model}` : ""}
                    </option>
                  ))}
                </select>

                {selectedOrder && (
                  <div className="mt-2 grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/50 px-4 py-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">Brand</p>
                      <p className="mt-0.5 truncate font-medium text-foreground">
                        {selectedOrder.brand?.nama_brand ?? "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Model Tas</p>
                      <p className="mt-0.5 truncate font-medium text-foreground">
                        {selectedOrder.product?.nama_model ?? "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Qty Pesanan</p>
                      <p className="mt-0.5 font-medium tabular-nums text-foreground">
                        {selectedOrder.qty.toLocaleString("id-ID")}{" "}
                        <span className="font-normal text-muted-foreground">
                          (sisa {remaining.toLocaleString("id-ID")})
                        </span>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Qty Kirim <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    className={inputCls}
                    value={form.qty_kirim}
                    onChange={(e) => setForm({ ...form, qty_kirim: e.target.value })}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Tanggal Kirim <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.tanggal_kirim}
                    onChange={(e) => setForm({ ...form, tanggal_kirim: e.target.value })}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Ekspedisi
                  </label>
                  <input
                    className={inputCls}
                    value={form.ekspedisi}
                    onChange={(e) => setForm({ ...form, ekspedisi: e.target.value })}
                    placeholder="mis. JNE, J&T, Kurir Internal"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    No. Resi
                  </label>
                  <input
                    className={inputCls}
                    value={form.no_resi}
                    onChange={(e) => setForm({ ...form, no_resi: e.target.value })}
                    placeholder="Nomor resi (opsional)"
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Catatan
                </label>
                <textarea
                  rows={3}
                  className={`${inputCls} resize-none`}
                  value={form.catatan}
                  onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                  placeholder="Alamat tujuan, penerima, kendala, dll."
                  disabled={saving}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border bg-muted/50 px-6 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Simpan Pengiriman"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <ModalShell
          title="Hapus Pengiriman"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <div className="px-6 py-5">
            <p className="text-sm text-muted-foreground">
              Yakin ingin menghapus pengiriman{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget.no_pengiriman}
              </span>
              ? Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
          <div className="flex justify-end gap-2 border-t border-border bg-muted/50 px-6 py-4">
            <button
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={onConfirmDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {deleting ? "Menghapus…" : "Ya, Hapus"}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}