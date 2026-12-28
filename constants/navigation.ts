import {
  LayoutDashboard,
  Building2,
  ShoppingBag,
  ClipboardList,
  Truck,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

export interface NavSubItem {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  short: string; // label singkat untuk bottom nav
  href: string;
  icon: LucideIcon;
  mobile: boolean; // tampil di bottom nav (maks 5)
  items?: NavSubItem[];
}

export interface NavGroup {
  id: string;
  label?: string; // undefined/kosong untuk grup utama (Dashboard)
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    items: [
      {
        label: "Dashboard",
        short: "Home",
        href: "/",
        icon: LayoutDashboard,
        mobile: true,
      },
    ],
  },
  {
    id: "master-data",
    label: "Master Data",
    items: [
      {
        label: "Brand Klien",
        short: "Brand",
        href: "/brands",
        icon: Building2,
        mobile: true,
      },
      {
        label: "Model Tas",
        short: "Model",
        href: "/products",
        icon: ShoppingBag,
        mobile: true,
      },
    ],
  },
  {
    id: "operations",
    label: "Operasional",
    items: [
      {
        label: "Pesanan",
        short: "Pesanan",
        href: "/orders",
        icon: ClipboardList,
        mobile: true,
        items: [
          {
            label: "Riwayat Pesanan",
            href: "/orders/history",
          },
        ],
      },
      {
        label: "Pengiriman",
        short: "Kirim",
        href: "/shipments",
        icon: Truck,
        mobile: true,
      },
    ],
  },
  {
    id: "analytics",
    label: "Analitik",
    items: [
      {
        label: "Laporan",
        short: "Laporan",
        href: "/reports",
        icon: BarChart3,
        mobile: false,
      },
    ],
  },
];

// Helper jika komponen bottom nav masih butuh array flat
export const MOBILE_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) =>
  group.items.filter((item) => item.mobile),
).slice(0, 5);
