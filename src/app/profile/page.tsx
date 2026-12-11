"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Car, ChevronRight, Clock, Database, LogOut, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ModuleHeader from "@/components/ModuleHeader";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <AuthGate>
      {(user) => (
        <div>
          <ModuleHeader title="Profil" subtitle="Akun & informasi sistem" />

          <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
            {/* Hero Profile Card matching reference Profile screen */}
            <section className="card-hero p-6 text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1456D8] text-white flex items-center justify-center text-xl font-bold shadow-sm">
                {(user.email?.[0] ?? "U").toUpperCase()}
              </div>
              <p className="text-base font-bold text-slate-900 mt-3 truncate">{user.email}</p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                {user.id}
              </p>

              {/* 4 Module Shortcuts */}
              <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-slate-100">
                <Link href="/finance" className="flex flex-col items-center gap-1.5 group">
                  <span className="w-11 h-11 rounded-full bg-blue-50 text-[#1456D8] flex items-center justify-center group-hover:bg-[#1456D8] group-hover:text-white transition-colors">
                    <Wallet className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">Keuangan</span>
                </Link>
                <Link href="/purifikasi" className="flex flex-col items-center gap-1.5 group">
                  <span className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Clock className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">Absensi</span>
                </Link>
                <Link href="/vehicle" className="flex flex-col items-center gap-1.5 group">
                  <span className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
                    <Car className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">Kendaraan</span>
                </Link>
                <Link href="/study" className="flex flex-col items-center gap-1.5 group">
                  <span className="w-11 h-11 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center group-hover:bg-sky-700 group-hover:text-white transition-colors">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">Belajar</span>
                </Link>
              </div>
            </section>

            {/* General Settings Group */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1 mb-2">
                Umum
              </p>
              <section className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100">
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1456D8] flex items-center justify-center shrink-0">
                      <Database className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Database Supabase</p>
                      <p className="text-xs text-slate-500">Sinkronisasi real-time per akun</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1456D8] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Keamanan RLS</p>
                      <p className="text-xs text-slate-500">Terproteksi kebijakan auth.uid()</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1456D8] flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Mode PWA</p>
                      <p className="text-xs text-slate-500">Siap diinstal di layar utama</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </section>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[48px] rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>
      )}
    </AuthGate>
  );
}
