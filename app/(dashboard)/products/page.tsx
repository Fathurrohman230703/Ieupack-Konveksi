"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import type { Brand, ProductWithBrand } from "@/types";
import {
  createProduct,
  deleteProduct,
  getProducts,
  removeProductImage,
  updateProduct,
  uploadProductImage,
} from "@/lib/services/productService";
import { getBrands } from "@/lib/services/brandService";

/* ---------- Helper ---------- */

interface FormState {
  nama_model: string;
  brand_id: string;
  kategori_bahan: string;
  harga_satuan: string;
  catatan: string;
}

const EMPTY_FORM: FormState = {
  nama_model: "",
  brand_id: "",
  kategori_bahan: "",
  harga_satuan: "",
  catatan: "",
};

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
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:bg-muted disabled:opacity-60 dark:bg-input/30 [&>option]:bg-popover [&>option]:text-popover-foreground";

/* ---------- Komponen kecil ---------- */

function ProductThumb({ p }: { p: Pick<ProductWithBrand, "nama_model" | "foto_url"> }) {
  if (p.foto_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={p.foto_url}
        alt={p.nama_model}
        className="h-12 w-12 rounded-lg border border-border bg-muted object-cover"
      />
    );
  }
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
      {initials(p.nama_model) || <ShoppingBag className="h-4 w-4" />}
    </span>
  );
}

function BrandChip({ brand }: { brand: ProductWithBrand["brand"] }) {
  if (!brand) return <span className="text-muted-foreground">-</span>;
  return (
    <div className="flex items-center gap-2.5">
      {brand.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logo_url}
          alt={brand.nama_brand}
          className="h-6 w-6 rounded-md border border-border bg-white object-contain"
        />
      ) : (
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-muted text-[10px] font-semibold text-muted-foreground">
          {initials(brand.nama_brand)}
        </span>
      )}
      <span className="text-foreground">{brand.nama_brand}</span>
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
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-xl">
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

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductWithBrand[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Modal form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductWithBrand | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Konfirmasi hapus
  const [deleteTarget, setDeleteTarget] = useState<ProductWithBrand | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const [p, b] = await Promise.all([getProducts(), getBrands()]);
      setProducts(p);
      setBrands(b);
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Gagal memuat data model tas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Preview foto
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.nama_model, p.brand?.nama_brand, p.kategori_bahan, p.catatan]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [products, query]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFile(null);
    setPreview(null);
    setRemovePhoto(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (p: ProductWithBrand) => {
    setEditing(p);
    setForm({
      nama_model: p.nama_model,
      brand_id: p.brand_id ?? "",
      kategori_bahan: p.kategori_bahan ?? "",
      harga_satuan: String(p.harga_satuan ?? 0),
      catatan: p.catatan ?? "",
    });
    setFile(null);
    setPreview(p.foto_url);
    setRemovePhoto(false);
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    setRemovePhoto(false);
  };

  const onClearPhoto = () => {
    setFile(null);
    setPreview(null);
    setRemovePhoto(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama_model.trim()) {
      setFormError("Nama model wajib diisi.");
      return;
    }
    const harga = Number(form.harga_satuan || 0);
    if (!Number.isFinite(harga) || harga < 0) {
      setFormError("Harga satuan tidak valid.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const oldPhoto = editing?.foto_url ?? null;
      let foto_url = oldPhoto;

      if (file) foto_url = await uploadProductImage(file);
      else if (removePhoto) foto_url = null;

      const payload = {
        nama_model: form.nama_model.trim(),
        brand_id: form.brand_id || null,
        kategori_bahan: orNull(form.kategori_bahan),
        harga_satuan: Math.round(harga),
        catatan: orNull(form.catatan),
        foto_url,
      };

      if (editing) await updateProduct(editing.id, payload);
      else await createProduct(payload);

      if (oldPhoto && oldPhoto !== foto_url) await removeProductImage(oldPhoto);

      setModalOpen(false);
      await fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan model tas.");
    } finally {
      setSaving(false);
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id, deleteTarget.foto_url);
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Gagal menghapus model tas.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-5">
      <PageHeader
        title="Model Tas"
        description="Kelola katalog model tas beserta foto, bahan, dan harga satuan."
        action={
          <button
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Tambah Model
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

      {/* Tabel */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-card-foreground">Daftar Model Tas</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {loading
                ? "Memuat data…"
                : query
                ? `${filtered.length} dari ${products.length} model`
                : `${products.length} model terdaftar`}
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari model, brand, bahan…"
              className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead>
              <tr className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-3 font-medium">Foto</th>
                <th className="px-4 py-3 font-medium">Nama Model</th>
                <th className="px-4 py-3 font-medium">Brand Klien</th>
                <th className="px-4 py-3 font-medium">Bahan / Kategori</th>
                <th className="px-4 py-3 text-right font-medium">Harga Satuan</th>
                <th className="px-4 py-3 font-medium">Catatan</th>
                <th className="px-6 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    <p className="mt-2 text-sm">Memuat data model tas…</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-foreground">
                      {query ? "Tidak ada hasil" : "Belum ada model tas"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {query
                        ? `Tidak ditemukan model yang cocok dengan “${query}”.`
                        : "Klik “Tambah Model” untuk membuat model pertama."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-6 py-3.5">
                      <ProductThumb p={p} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      {p.nama_model}
                    </td>
                    <td className="px-4 py-3.5">
                      <BrandChip brand={p.brand} />
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {p.kategori_bahan ?? "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-foreground">
                      {rupiah(p.harga_satuan ?? 0)}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-muted-foreground">
                      {p.catatan ?? "-"}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-destructive transition-colors hover:border-destructive/30 hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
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
        <ModalShell
          title={editing ? "Edit Model Tas" : "Tambah Model Tas"}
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

              {/* Foto */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Foto Model
                </label>
                <div className="flex items-center gap-4">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="Preview foto"
                      className="h-20 w-20 rounded-lg border border-border bg-muted object-cover"
                    />
                  ) : (
                    <span className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                        {preview ? "Ganti foto" : "Pilih foto"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={onPickFile}
                          disabled={saving}
                          className="hidden"
                        />
                      </label>
                      {preview && (
                        <button
                          type="button"
                          onClick={onClearPhoto}
                          disabled={saving}
                          className="text-xs font-medium text-destructive hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">PNG, JPG, atau WEBP. Maks 2 MB.</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Nama Model <span className="text-destructive">*</span>
                </label>
                <input
                  className={inputCls}
                  value={form.nama_model}
                  onChange={(e) => setForm({ ...form, nama_model: e.target.value })}
                  placeholder="mis. Tote Bag Canvas"
                  disabled={saving}
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Brand Klien <span className="text-xs font-normal text-muted-foreground">(opsional)</span>
                </label>
                <select
                  className={inputCls}
                  value={form.brand_id}
                  onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                  disabled={saving}
                >
                  <option value="">— Tanpa brand —</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nama_brand}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Bahan / Kategori
                  </label>
                  <input
                    className={inputCls}
                    value={form.kategori_bahan}
                    onChange={(e) => setForm({ ...form, kategori_bahan: e.target.value })}
                    placeholder="mis. Kanvas 12 oz"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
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
                  {Number(form.harga_satuan) > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {rupiah(Number(form.harga_satuan))}
                    </p>
                  )}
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
                  placeholder="Spesifikasi tambahan, ukuran, warna, dll."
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
                {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Simpan Model"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <ModalShell
          title="Hapus Model Tas"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <div className="px-6 py-5">
            <p className="text-sm text-muted-foreground">
              Yakin ingin menghapus{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget.nama_model}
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