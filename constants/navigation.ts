import {
  LayoutDashboard,
  Building2,
  ShoppingBag,
  ClipboardList,
  Truck,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  short: string; // label singkat untuk bottom nav
  href: string;
  icon: LucideIcon;
  mobile: boolean; // tampil di bottom nav (maks 5)
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", short: "Home", href: "/", icon: LayoutDashboard, mobile: true },
  { label: "Brand Klien", short: "Brand", href: "/brands", icon: Building2, mobile: true },
  { label: "Model Tas", short: "Model", href: "/products", icon: ShoppingBag, mobile: true },
  { label: "Pesanan", short: "Pesanan", href: "/orders", icon: ClipboardList, mobile: true },
  { label: "Pengiriman", short: "Kirim", href: "/shipments", icon: Truck, mobile: true },
  { label: "Laporan", short: "Laporan", href: "/reports", icon: BarChart3, mobile: false },
];