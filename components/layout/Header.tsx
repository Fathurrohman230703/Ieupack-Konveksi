import { Bell, Search } from "lucide-react";
import Logo from "./Logo";

export default function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:h-16 lg:px-8">
      {/* Mobile/tablet: identitas IEUPACK */}
      <div className="lg:hidden">
        <Logo size="sm" />
      </div>

      {/* Pencarian (tablet ke atas) */}
      <div className="relative hidden w-full max-w-sm sm:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Cari brand, model, pesanan..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400 focus:bg-white"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button
          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
          aria-label="Notifikasi"
        >
          <Bell className="h-4 w-4" />
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
          AD
        </div>
      </div>
    </header>
  );
}