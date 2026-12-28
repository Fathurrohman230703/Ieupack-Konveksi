"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import type { Brand } from "@/types";
import {
  createBrand,
  deleteBrand,
  getBrands,
  removeBrandLogo,
  updateBrand,
  uploadBrandLogo,
} from "@/lib/services/brandService";

/* ---------- Helper ---------- */

interface FormState {
  nama_brand: string;
  nama_kontak: string;
  no_telepon: string;
  alamat: string;
}

const EMPTY_FORM: FormState = {
  nama_brand: "",
  nama_kontak: "",
  no_telepon: "",
  alamat: "",
};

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

function BrandLogo({ brand }: { brand: Pick<Brand, "nama_brand" | "logo_url"> }) {
  if (brand.logo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={brand.logo_url}
        alt={brand.nama_brand}
        className="h-10 w-10 rounded-lg border border-border bg-white object-contain"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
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

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Modal form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Konfirmasi hapus
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBrands = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      setBrands(await getBrands());
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "Gagal memuat data brand.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  // Bersihkan object URL preview
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFile(null);
    setPreview(null);
    setRemoveLogo(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (b: Brand) => {
    setEditing(b);
    setForm({
      nama_brand: b.nama_brand,
      nama_kontak: b.nama_kontak ?? "",
      no_telepon: b.no_telepon ?? "",
      alamat: b.alamat ?? "",
    });
    setFile(null);
    setPreview(b.logo_url);
    setRemoveLogo(false);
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
    setRemoveLogo(false);
  };

  const onClearLogo = () => {
    setFile(null);
    setPreview(null);
    setRemoveLogo(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama_brand.trim()) {
      setFormError("Nama brand wajib diisi.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const oldLogo = editing?.logo_url ?? null;
      let logo_url = oldLogo;

      if (file) logo_url = await uploadBrandLogo(file);
      else if (removeLogo) logo_url = null;

      const payload = {
        nama_brand: form.nama_brand.trim(),
        nama_kontak: orNull(form.nama_kontak),
        no_telepon: orNull(form.no_telepon),
        alamat: orNull(form.alamat),
        logo_url,
      };

      if (editing) await updateBrand(editing.id, payload);
      else await createBrand(payload);

      // Hapus file logo lama jika sudah diganti / dihapus
      if (oldLogo && oldLogo !== logo_url) await removeBrandLogo(oldLogo);

      setModalOpen(false);
      await fetchBrands();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan brand.");
    } finally {
      setSaving(false);
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBrand(deleteTarget.id, deleteTarget.logo_url);
      setDeleteTarget(null);
      await fetchBrands();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Gagal menghapus brand.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-5">
      <PageHeader
        title="Brand Klien"
        description="Kelola data brand klien beserta logo dan kontak PIC."
        action={
          <button
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Tambah Brand
          </button>
        }
      />

      {pageError && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive dark:border-destructive/40 dark:bg-destructive/15">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">{pageError}</p>
          <button onClick={fetchBrands} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      )}

      {/* Tabel */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-card-foreground">Daftar Brand</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {loading ? "Memuat data…" : `${brands.length} brand terdaftar`}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-3 font-medium">Logo</th>
                <th className="px-4 py-3 font-medium">Nama Brand</th>
                <th className="px-4 py-3 font-medium">PIC / Kontak</th>
                <th className="px-4 py-3 font-medium">No. Telepon</th>
                <th className="px-4 py-3 font-medium">Alamat</th>
                <th className="px-6 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    <p className="mt-2 text-sm">Memuat data brand…</p>
                  </td>
                </tr>
              ) : brands.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-foreground">
                      Belum ada brand
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Klik “Tambah Brand” untuk menambahkan klien pertama.
                    </p>
                  </td>
                </tr>
              ) : (
                brands.map((b) => (
                  <tr key={b.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-6 py-3.5">
                      <BrandLogo brand={b} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      {b.nama_brand}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{b.nama_kontak ?? "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">
                      {b.no_telepon ?? "-"}
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3.5 text-muted-foreground">
                      {b.alamat ?? "-"}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(b)}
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
          title={editing ? "Edit Brand" : "Tambah Brand"}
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

              {/* Logo */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Logo Brand
                </label>
                <div className="flex items-center gap-4">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="Preview logo"
                      className="h-16 w-16 rounded-lg border border-border bg-white object-contain"
                    />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                        {preview ? "Ganti gambar" : "Pilih gambar"}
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
                          onClick={onClearLogo}
                          disabled={saving}
                          className="text-xs font-medium text-destructive hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">PNG, JPG, WEBP, atau SVG. Maks 2 MB.</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Nama Brand <span className="text-destructive">*</span>
                </label>
                <input
                  className={inputCls}
                  value={form.nama_brand}
                  onChange={(e) => setForm({ ...form, nama_brand: e.target.value })}
                  placeholder="mis. Nusa Craft"
                  disabled={saving}
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    PIC / Nama Kontak
                  </label>
                  <input
                    className={inputCls}
                    value={form.nama_kontak}
                    onChange={(e) => setForm({ ...form, nama_kontak: e.target.value })}
                    placeholder="mis. Rina Wulandari"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    No. Telepon
                  </label>
                  <input
                    className={inputCls}
                    value={form.no_telepon}
                    onChange={(e) => setForm({ ...form, no_telepon: e.target.value })}
                    placeholder="mis. 0812 3456 7890"
                    inputMode="tel"
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Alamat
                </label>
                <textarea
                  rows={3}
                  className={`${inputCls} resize-none`}
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  placeholder="Alamat lengkap brand"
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
                {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Simpan Brand"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <ModalShell
          title="Hapus Brand"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <div className="px-6 py-5">
            <p className="text-sm text-muted-foreground">
              Yakin ingin menghapus{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget.nama_brand}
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