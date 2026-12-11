"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Wallet,
  Clock,
  Car,
  BookOpen,
  User,
  LogOut,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { name: "Beranda", href: "/", icon: LayoutGrid },
  { name: "Keuangan", href: "/finance", icon: Wallet },
  { name: "Absensi", href: "/purifikasi", icon: Clock },
  { name: "Kendaraan", href: "/vehicle", icon: Car },
  { name: "Belajar", href: "/study", icon: BookOpen },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/login") {
    return <main className="min-h-screen bg-white">{children}</main>;
  }

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F6F8FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200/80 px-4 py-6 justify-between z-30">
        <div>
          <Link href="/" className="flex items-center gap-3 px-3 mb-8">
            <Image
              src="/logo.png"
              alt="Logo App Khusus"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200/80 p-1 shadow-xs"
            />
            <div>
              <p className="text-sm font-bold text-slate-900 leading-tight">App Khusus</p>
              <p className="text-[11px] text-slate-500">Personal Super-App</p>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all min-h-[44px] ${
                    active
                      ? "bg-[#1456D8] text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] ${active ? "text-white" : "text-slate-500"}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 border-t border-slate-100 pt-4">
          <Link
            href="/profile"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
              pathname === "/profile"
                ? "bg-blue-50 text-[#1456D8]"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <User className="w-[18px] h-[18px]" />
            <span>Profil & Pengaturan</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors min-h-[44px]"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="mx-auto w-full max-w-4xl">{children}</div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200/90 px-2 py-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.04)]"
      >
        <div className="mx-auto max-w-md flex items-center justify-between gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex-1 flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors ${
                  active ? "text-[#1456D8]" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {active && (
                  <span className="absolute top-0 w-6 h-0.5 rounded-full bg-[#1456D8]" />
                )}
                <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
                <span className="text-[10px] font-semibold mt-0.5">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
