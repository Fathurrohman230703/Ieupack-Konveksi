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
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Brand Klien", href: "/brands", icon: Building2 },
  { label: "Model Tas", href: "/products", icon: ShoppingBag },
  { label: "Pesanan", href: "/orders", icon: ClipboardList },
  { label: "Pengiriman", href: "/shipments", icon: Truck },
  { label: "Laporan", href: "/reports", icon: BarChart3 },
];