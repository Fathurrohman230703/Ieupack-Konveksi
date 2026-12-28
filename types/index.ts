export interface Brand {
  id: string;
  nama_brand: string;
  logo_url: string | null;
  nama_kontak: string | null;
  no_telepon: string | null;
  alamat: string | null;
  created_at: string;
}

export type BrandInput = Omit<Brand, "id" | "created_at">;

export interface Product {
  id: string;
  brand_id: string | null;
  nama_model: string;
  kategori_bahan: string | null;
  harga_satuan: number;
  foto_url: string | null;
  catatan: string | null;
  created_at: string;
}

export type ProductInput = Omit<Product, "id" | "created_at">;

export interface ProductWithBrand extends Product {
  brand: Pick<Brand, "id" | "nama_brand" | "logo_url"> | null;
}

export type OrderStatus = "Menunggu" | "Produksi" | "Pengiriman" | "Selesai";

export const ORDER_STATUSES: OrderStatus[] = [
  "Menunggu",
  "Produksi",
  "Pengiriman",
  "Selesai",
];

export interface Order {
  id: string;
  no_pesanan: string;
  brand_id: string | null;
  product_id: string | null;
  qty: number;
  harga_satuan: number;
  total_harga: number;
  tanggal_pesan: string; // yyyy-mm-dd
  tanggal_deadline: string | null;
  tanggal_selesai: string | null; // diisi saat status Selesai
  status: OrderStatus;
  catatan: string | null;
  created_at: string;
}

export type OrderInput = Omit<Order, "id" | "created_at" | "tanggal_selesai"> & {
  tanggal_selesai?: string | null;
};

export type CompletedOrder = Omit<OrderWithRelations, "qty_terkirim">;

export interface OrderWithRelations extends Order {
  brand: Pick<Brand, "id" | "nama_brand" | "logo_url"> | null;
  product: Pick<Product, "id" | "nama_model" | "foto_url"> | null;
  qty_terkirim: number; // akumulasi qty_kirim dari shipments
}

export type ShipmentStatus = "Dikirim" | "Diterima" | "Tertunda";

export const SHIPMENT_STATUSES: ShipmentStatus[] = ["Dikirim", "Diterima", "Tertunda"];

export interface Shipment {
  id: string;
  order_id: string;
  no_pengiriman: string;
  qty_kirim: number;
  tanggal_kirim: string; // yyyy-mm-dd
  ekspedisi: string | null;
  no_resi: string | null;
  status_kirim: ShipmentStatus;
  catatan: string | null;
  created_at: string;
}

export type ShipmentInput = Omit<Shipment, "id" | "created_at">;

export interface ShipmentWithOrder extends Shipment {
  order: {
    id: string;
    no_pesanan: string;
    qty: number;
    brand: Pick<Brand, "id" | "nama_brand" | "logo_url"> | null;
    product: Pick<Product, "id" | "nama_model"> | null;
  } | null;
}

export type UserRole = "owner" | "admin";

export interface Profile {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  is_active: boolean;
}