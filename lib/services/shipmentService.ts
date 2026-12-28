import { supabase } from "@/lib/supabase";
import type { Shipment, ShipmentInput, ShipmentWithOrder } from "@/types";

const SELECT_WITH_ORDER =
  "*, order:orders(id, no_pesanan, qty, brand:brands(id, nama_brand, logo_url), product:products(id, nama_model))";

/**
 * Sinkronkan status pesanan dengan total pengiriman:
 * - ada pengiriman & status Menunggu/Produksi -> Pengiriman
 * - tidak ada pengiriman & status Pengiriman  -> Produksi
 * Status "Selesai" tidak pernah diubah otomatis.
 */
export async function syncOrderStatus(orderId: string) {
  const [orderRes, shipRes] = await Promise.all([
    supabase.from("orders").select("id, status, qty").eq("id", orderId).maybeSingle(),
    supabase.from("shipments").select("qty_kirim").eq("order_id", orderId),
  ]);
  const order = orderRes.data;
  if (!order) return;

  const total = (shipRes.data ?? []).reduce((s, x) => s + x.qty_kirim, 0);

  let next = order.status as string;
  let clearDate = false;

  if (order.status === "Selesai") {
    // pengiriman berkurang di bawah qty pesanan -> buka kembali
    if (total < order.qty) {
      next = total > 0 ? "Pengiriman" : "Produksi";
      clearDate = true;
    }
  } else if (total > 0 && (order.status === "Menunggu" || order.status === "Produksi")) {
    next = "Pengiriman";
  } else if (total === 0 && order.status === "Pengiriman") {
    next = "Produksi";
  }

  if (next !== order.status) {
    await supabase
      .from("orders")
      .update({ status: next, ...(clearDate ? { tanggal_selesai: null } : {}) })
      .eq("id", orderId);
  }
}
export async function getShipments(): Promise<ShipmentWithOrder[]> {
  const { data, error } = await supabase
    .from("shipments")
    .select(SELECT_WITH_ORDER)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ShipmentWithOrder[];
}

export async function createShipment(input: ShipmentInput): Promise<Shipment> {
  const { data, error } = await supabase
    .from("shipments")
    .insert(input)
    .select()
    .single();

  if (error) throw new Error(error.message);
  await syncOrderStatus(input.order_id);
  return data as Shipment;
}

export async function updateShipment(
  id: string,
  input: Partial<ShipmentInput>
): Promise<Shipment> {
  // simpan order lama (jika pesanan diganti saat edit)
  const { data: before } = await supabase
    .from("shipments")
    .select("order_id")
    .eq("id", id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("shipments")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  const shipment = data as Shipment;
  await syncOrderStatus(shipment.order_id);
  if (before?.order_id && before.order_id !== shipment.order_id) {
    await syncOrderStatus(before.order_id);
  }
  return shipment;
}

export async function deleteShipment(id: string) {
  const { data: before } = await supabase
    .from("shipments")
    .select("order_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("shipments").delete().eq("id", id);
  if (error) throw new Error(error.message);

  if (before?.order_id) await syncOrderStatus(before.order_id);
}

/** Nomor pengiriman berikutnya, format SHP-0001. */
export async function generateShipmentNumber(): Promise<string> {
  const { data, error } = await supabase
    .from("shipments")
    .select("no_pengiriman")
    .like("no_pengiriman", "SHP-%")
    .order("no_pengiriman", { ascending: false })
    .limit(1);

  if (error) throw new Error(error.message);

  const last = data?.[0]?.no_pengiriman as string | undefined;
  const lastNum = last ? parseInt(last.replace("SHP-", ""), 10) : 0;
  const next = (Number.isFinite(lastNum) ? lastNum : 0) + 1;

  return `SHP-${String(next).padStart(4, "0")}`;
}