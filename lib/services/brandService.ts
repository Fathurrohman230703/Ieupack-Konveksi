import { supabase } from "@/lib/supabase";
import type { Brand, BrandInput } from "@/types";

const BUCKET = "brand-logos";
const MAX_LOGO_SIZE = 2 * 1024 * 1024; // 2 MB

export async function getBrands(): Promise<Brand[]> {
  const { data, error } = await supabase
    .from("brands")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Brand[];
}

export async function createBrand(input: BrandInput): Promise<Brand> {
  const { data, error } = await supabase
    .from("brands")
    .insert(input)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Brand;
}

export async function updateBrand(
  id: string,
  input: Partial<BrandInput>
): Promise<Brand> {
  const { data, error } = await supabase
    .from("brands")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Brand;
}

export async function deleteBrand(id: string, logoUrl?: string | null) {
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) throw new Error(error.message);

  // Bersihkan file logo (best-effort, tidak menggagalkan penghapusan)
  if (logoUrl) await removeBrandLogo(logoUrl);
}

export async function uploadBrandLogo(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar (PNG, JPG, WEBP, SVG).");
  }
  if (file.size > MAX_LOGO_SIZE) {
    throw new Error("Ukuran logo maksimal 2 MB.");
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function removeBrandLogo(publicUrl: string) {
  const marker = `/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;

  const path = publicUrl.slice(idx + marker.length);
  await supabase.storage.from(BUCKET).remove([path]);
}