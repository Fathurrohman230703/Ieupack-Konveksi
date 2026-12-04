"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ClipboardList,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import {
  ORDER_STATUSES,
  type Brand,
  type OrderStatus,
  type OrderWithRelations,
  type ProductWithBrand,
} from "@/types";
import {
  createOrder,
  deleteOrder,
  generateOrderNumber,
  getOrders,
  updateOrder,
} from "@/lib/services/orderService";
import { getBrands } from "@/lib/services/brandService";
import { getProducts } from "@/lib/services/productService";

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

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 disabled:bg-slate-50";

const STATUS_META: Record<OrderStatus, { badge: string; dot: string }> = {
  Menunggu: { badge: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  Produksi: { badge: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
  Pengiriman: { badge: "bg-violet-50 text-violet-700 ring-violet-600/20", dot: "bg-violet-500" },
  Selesai: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
};

interface FormState {
  no_pesanan: string;
  brand_id: string;
  product_id: string;
  qty: string;
  harga_satuan: string;
  tanggal_pesan: string;
  tanggal_deadline: string;
  status: OrderStatus;
  catatan: string;
}

const emptyForm = (): FormState => ({
  no_pesanan: "",
  brand_id: "",
  product_id: "",
  qty: "1",
  harga_satuan: "",
  tanggal_pesan: "", // diisi saat modal dibuka
  tanggal_deadline: "",
  status: "Menunggu",
  catatan: "",
});

/* ---------- Komponen kecil ---------- */

function StatusSelect({
  value,
  disabled,
  onChange,
}: {
  value: OrderStatus;
  disabled?: boolean;
  onChange: (s: OrderStatus) => void;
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
        onChange={(e) => onChange(e.target.value as OrderStatus)}
        className={`cursor-pointer appearance-none rounded-full py-1 pl-6 pr-7 text-xs font-medium ring-1 ring-inset outline-none disabled:cursor-wait disabled:opacity-60 ${meta.badge}`}
        aria-label="Ubah status"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-60" />
    </div>
  );
}

function QtyCell({ total, shipped }: { total: number; shipped: number }) {
  const sisa = Math.max(0, total - shipped);
  const pct = total > 0 ? Math.min(100, Math.round((shipped / total) * 100)) : 0;
  const fmt = (n: number) => n.toLocaleString("id-ID");

  return (
    <div className="w-full space-y-1 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-500">Total</span>
        <span className="font-semibold tabular-nums text-slate-900">{fmt(total)} pcs</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-500">Terkirim</span>
        <span className="font-medium tabular-nums text-violet-700">{fmt(shipped)} pcs</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-500">Sisa Produksi</span>
        <span
          className={`font-medium tabular-nums ${sisa === 0 ? "text-emerald-600" : "text-amber-600"}`}
        >
          {fmt(sisa)} pcs
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function BrandCell({ brand }: { brand: OrderWithRelations["brand"] }) {
  if (!brand) return <span className="text-slate-400">-</span>;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {brand.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logo_url}
          alt={brand.nama_brand}
          className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
        />
      ) : (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-600">
          {initials(brand.nama_brand)}
        </span>
      )}
      <span className="truncate font-medium text-slate-700">{brand.nama_brand}</span>
    </div>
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
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<ProductWithBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"Semua" | OrderStatus>("Semua");
  const [query, setQuery] = useState("");

  // Modal form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OrderWithRelations | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hapus & ubah status cepat
  const [deleteTarget, setDeleteTarget] = useState<OrderWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const [o, b, p] = await Promise.all([getOrders(), getBrands(), getProducts()]);
      setOrders(o);
      setBrands(b);
      setProducts(p);
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Gagal memuat data pesanan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ----- Turunan data ----- */

  const counts = useMemo(() => {
    const c: Record<string, number> = { Semua: orders.length };
    ORDER_STATUSES.forEach((s) => (c[s] = orders.filter((o) => o.status === s).length));
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "Semua" && o.status !== statusFilter) return false;
      if (!q) return true;
      return [o.no_pesanan, o.brand?.nama_brand, o.product?.nama_model]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [orders, statusFilter, query]);

  // Produk di form: jika brand dipilih, utamakan produk brand itu
  const productOptions = useMemo(() => {
    if (!form.brand_id) return products;
    return products.filter((p) => p.brand_id === form.brand_id || p.id === form.product_id);
  }, [products, form.brand_id, form.product_id]);

  const qtyNum = Math.max(0, Math.floor(Number(form.qty) || 0));
  const hargaNum = Math.max(0, Math.round(Number(form.harga_satuan) || 0));
  const totalNum = qtyNum * hargaNum;

  /* ----- Modal handlers ----- */

  const openCreate = async () => {
    setEditing(null);
    setForm({ ...emptyForm(), tanggal_pesan: todayIso() });
    setFormError(null);
    setModalOpen(true);
    try {
      const no = await generateOrderNumber();
      setForm((f) => ({ ...f, no_pesanan: no }));
    } catch {
      // nomor bisa diisi manual
    }
  };

  const openEdit = (o: OrderWithRelations) => {
    setEditing(o);
    setForm({
      no_pesanan: o.no_pesanan,
      brand_id: o.brand_id ?? "",
      product_id: o.product_id ?? "",
      qty: String(o.qty),
      harga_satuan: String(o.harga_satuan),
      tanggal_pesan: o.tanggal_pesan,
      tanggal_deadline: o.tanggal_deadline ?? "",
      status: o.status,
      catatan: o.catatan ?? "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const onPickProduct = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    setForm((f) => ({
      ...f,
      product_id: productId,
      harga_satuan: p ? String(p.harga_satuan ?? 0) : f.harga_satuan,
      brand_id: p?.brand_id && !f.brand_id ? p.brand_id : f.brand_id,
    }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.no_pesanan.trim()) return setFormError("Nomor pesanan wajib diisi.");
    if (!form.tanggal_pesan) return setFormError("Tanggal pesan wajib diisi.");
    if (qtyNum < 1) return setFormError("Qty minimal 1.");
    if (editing && qtyNum < editing.qty_terkirim) {
      return setFormError(
        `Qty pesanan tidak boleh di bawah qty yang sudah terkirim (${editing.qty_terkirim.toLocaleString("id-ID")} pcs).`
      );
    }
    if (form.tanggal_deadline && form.tanggal_deadline < form.tanggal_pesan) {
      return setFormError("Deadline tidak boleh sebelum tanggal pesan.");
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        no_pesanan: form.no_pesanan.trim(),
        brand_id: form.brand_id || null,
        product_id: form.product_id || null,
        qty: qtyNum,
        harga_satuan: hargaNum,
        total_harga: totalNum,
        tanggal_pesan: form.tanggal_pesan,
        tanggal_deadline: form.tanggal_deadline || null,
        status: form.status,
        catatan: orNull(form.catatan),
      };

      if (editing) await updateOrder(editing.id, payload);
      else await createOrder(payload);

      setModalOpen(false);
      await fetchData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan pesanan.";
      setFormError(
        msg.includes("duplicate key")
          ? "Nomor pesanan sudah dipakai. Ganti nomor lalu simpan lagi."
          : msg
      );
    } finally {
      setSaving(false);
    }
  };

  const onQuickStatus = async (o: OrderWithRelations, status: OrderStatus) => {
    if (status === o.status) return;
    setStatusBusyId(o.id);
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
    try {
      await updateOrder(o.id, { status });
    } catch (err) {
      setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: o.status } : x)));
      setPageError(err instanceof Error ? err.message : "Gagal mengubah status.");
    } finally {
      setStatusBusyId(null);
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteOrder(deleteTarget.id);
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Gagal menghapus pesanan.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filterTabs: ("Semua" | OrderStatus)[] = ["Semua", ...ORDER_STATUSES];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Pesanan"
        description="Pantau pesanan klien, tenggat, dan status produksi."
        action={
          <button
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Pesanan Baru
          </button>
        }
      />

      {pageError && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">{pageError}</p>
          <button onClick={fetchData} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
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
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s}
                  <span
                    className={`rounded-md px-1.5 text-xs tabular-nums ${
                      active ? "bg-white/20" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {counts[s] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari no. pesanan, brand, model…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-t border-slate-200">
          <table className="w-full min-w-[1020px] table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[120px]" />
              <col className="w-[170px]" />
              <col className="w-[140px]" />
              <col className="w-[170px]" />
              <col className="w-[120px]" />
              <col className="w-[100px]" />
              <col className="w-[120px]" />
              <col className="w-[80px]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 font-medium">No. Pesanan</th>
                <th className="px-4 py-3 font-medium">Brand Klien</th>
                <th className="px-4 py-3 font-medium">Model Tas</th>
                <th className="px-4 py-3 font-medium">Kuantitas</th>
                <th className="px-4 py-3 text-right font-medium">Total Harga</th>
                <th className="px-4 py-3 font-medium">Deadline</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-slate-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    <p className="mt-2 text-sm">Memuat data pesanan…</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <ClipboardList className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-slate-900">
                      {orders.length === 0 ? "Belum ada pesanan" : "Tidak ada hasil"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {orders.length === 0
                        ? "Klik “Pesanan Baru” untuk membuat pesanan pertama."
                        : "Coba ubah filter status atau kata kunci pencarian."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="align-top transition-colors hover:bg-slate-50/60">
                    <td className="px-4 py-3.5">
                      <p className="truncate font-medium text-slate-900">{o.no_pesanan}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{formatDate(o.tanggal_pesan)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <BrandCell brand={o.brand} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="truncate text-slate-600" title={o.product?.nama_model ?? ""}>
                        {o.product?.nama_model ?? "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <QtyCell total={o.qty} shipped={o.qty_terkirim} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium tabular-nums text-slate-900">
                      <span className="whitespace-nowrap">{rupiah(o.total_harga)}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDate(o.tanggal_deadline)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusSelect
                        value={o.status}
                        disabled={statusBusyId === o.id}
                        onChange={(s) => onQuickStatus(o, s)}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEdit(o)}
                          title="Edit"
                          aria-label="Edit pesanan"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(o)}
                          title="Hapus"
                          aria-label="Hapus pesanan"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit */}
      {modalOpen && (
        <ModalShell title={editing ? "Edit Pesanan" : "Pesanan Baru"} onClose={closeModal}>
          <form onSubmit={onSubmit}>
            <div className="space-y-5 px-6 py-5">
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    No. Pesanan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    className={inputCls}
                    value={form.no_pesanan}
                    onChange={(e) => setForm({ ...form, no_pesanan: e.target.value })}
                    placeholder="ORD-0001"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    className={inputCls}
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}
                    disabled={saving}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Brand Klien
                  </label>
                  <select
                    className={inputCls}
                    value={form.brand_id}
                    onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                    disabled={saving}
                  >
                    <option value="">— Pilih brand —</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama_brand}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Model Tas
                  </label>
                  <select
                    className={inputCls}
                    value={form.product_id}
                    onChange={(e) => onPickProduct(e.target.value)}
                    disabled={saving}
                  >
                    <option value="">— Pilih model —</option>
                    {productOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama_model}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Qty <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    className={inputCls}
                    value={form.qty}
                    onChange={(e) => setForm({ ...form, qty: e.target.value })}
                    disabled={saving}
                  />
                  {editing && editing.qty_terkirim > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      Sudah terkirim {editing.qty_terkirim.toLocaleString("id-ID")} pcs
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    inputMode="numeric"
                    className={inputCls}
                    value={form.harga_satuan}
                    onChange={(e) => setForm({ ...form, harga_satuan: e.target.value })}
                    placeholder="0"
                    disabled={saving}
                  />
                </div>
              </div>

              {/* Total otomatis */}
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-xs text-slate-500">Total Harga</p>
                  <p className="text-xs text-slate-400">
                    {qtyNum.toLocaleString("id-ID")} × {rupiah(hargaNum)}
                  </p>
                </div>
                <p className="text-lg font-semibold tabular-nums text-slate-900">
                  {rupiah(totalNum)}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Tanggal Pesan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.tanggal_pesan}
                    onChange={(e) => setForm({ ...form, tanggal_pesan: e.target.value })}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Deadline
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    min={form.tanggal_pesan || undefined}
                    value={form.tanggal_deadline}
                    onChange={(e) => setForm({ ...form, tanggal_deadline: e.target.value })}
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Catatan
                </label>
                <textarea
                  rows={3}
                  className={`${inputCls} resize-none`}
                  value={form.catatan}
                  onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                  placeholder="Warna, ukuran, sablon, permintaan khusus, dll."
                  disabled={saving}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Simpan Pesanan"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <ModalShell
          title="Hapus Pesanan"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <div className="px-6 py-5">
            <p className="text-sm text-slate-600">
              Yakin ingin menghapus pesanan{" "}
              <span className="font-semibold text-slate-900">{deleteTarget.no_pesanan}</span>?
              Pengiriman yang terkait pesanan ini juga akan terhapus. Tindakan ini tidak dapat
              dibatalkan.
            </p>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-4">
            <button
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={onConfirmDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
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