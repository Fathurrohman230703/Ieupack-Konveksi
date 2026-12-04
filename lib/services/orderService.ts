import { supabase } from "@/lib/supabase";
import type { Order, OrderInput, OrderWithRelations } from "@/types";

const SELECT_WITH_RELATIONS =
  "*, brand:brands(id, nama_brand, logo_url), product:products(id, nama_model, foto_url), shipments(qty_kirim)";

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

export async function createOrder(input: OrderInput): Promise<Order> {
  const { data, error } = await supabase
    .from("orders")
    .insert(input)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Order;
}

export async function updateOrder(
  id: string,
  input: Partial<OrderInput>
): Promise<Order> {
  const { data, error } = await supabase
    .from("orders")
    .update(input)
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