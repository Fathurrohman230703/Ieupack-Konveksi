import { supabase } from "@/lib/supabase";
import { todayIso } from "@/lib/period";
import type { CompletedOrder, Order, OrderInput, OrderWithRelations } from "@/types";

const SELECT_WITH_RELATIONS =
  "*, brand:brands(id, nama_brand, logo_url), product:products(id, nama_model, foto_url), shipments(qty_kirim)";

const SELECT_COMPLETED =
  "*, brand:brands(id, nama_brand, logo_url), product:products(id, nama_model, foto_url)";

type RawOrder = Omit<OrderWithRelations, "qty_terkirim"> & {
  shipments: { qty_kirim: number }[] | null;
};

export async function getOrders(): Promise<OrderWithRelations[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(SELECT_WITH_RELATIONS)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as RawOrder[]).map(({ shipments, ...o }) => ({
    ...o,
    qty_terkirim: (shipments ?? []).reduce((sum, s) => sum + s.qty_kirim, 0),
  }));
}

/** Pesanan berstatus Selesai, terbaru berdasarkan tanggal_selesai */
export async function getCompletedOrders(): Promise<CompletedOrder[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(SELECT_COMPLETED)
    .eq("status", "Selesai")
    .order("tanggal_selesai", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CompletedOrder[];
}

export async function createOrder(input: OrderInput): Promise<Order> {
  const payload: OrderInput = { ...input };
  if (payload.status === "Selesai" && !payload.tanggal_selesai) {
    payload.tanggal_selesai = todayIso();
  }

  const { data, error } = await supabase.from("orders").insert(payload).select().single();
  if (error) throw new Error(error.message);
  return data as Order;
}

export async function updateOrder(
  id: string,
  input: Partial<OrderInput>
): Promise<Order> {
  const patch: Partial<OrderInput> = { ...input };

  // Sinkronkan tanggal_selesai dengan perubahan status
  if (input.status !== undefined && input.tanggal_selesai === undefined) {
    if (input.status === "Selesai") {
      const { data: cur } = await supabase
        .from("orders")
        .select("tanggal_selesai")
        .eq("id", id)
        .maybeSingle();
      if (!cur?.tanggal_selesai) patch.tanggal_selesai = todayIso();
    } else {
      patch.tanggal_selesai = null;
    }
  }

  const { data, error } = await supabase
    .from("orders")
    .update(patch)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Order;
}

export async function deleteOrder(id: string) {
  const { error } = await supabase.from("orders").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Nomor pesanan berikutnya, format ORD-0001. */
export async function generateOrderNumber(): Promise<string> {
  const { data, error } = await supabase
    .from("orders")
    .select("no_pesanan")
    .like("no_pesanan", "ORD-%")
    .order("no_pesanan", { ascending: false })
    .limit(1);

  if (error) throw new Error(error.message);

  const last = data?.[0]?.no_pesanan as string | undefined;
  const lastNum = last ? parseInt(last.replace("ORD-", ""), 10) : 0;
  const next = (Number.isFinite(lastNum) ? lastNum : 0) + 1;

  return `ORD-${String(next).padStart(4, "0")}`;
}