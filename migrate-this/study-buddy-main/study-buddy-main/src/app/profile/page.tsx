'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Moon,
  Sun,
  LogOut,
  ArrowLeft,
  Info,
  ShieldCheck,
  Mail,
  ChevronRight,
} from 'lucide-react';

export default function ProfilePage() {
  const [userEmail, setUserEmail] = useState<string>('');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // 1. Cek User Session
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setUserEmail(session.user.email || 'Pengguna');
      setLoading(false);
    };

    checkUser();

    // 2. Cek Status Dark Mode Saat Ini
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
  }, [router]);

  // Toggle Dark Mode
  const handleToggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDarkMode(true);
    }
  };

  // Process Logout
  const handleLogout = async () => {
    if (confirm('Apakah Anda yakin ingin keluar?')) {
      await supabase.auth.signOut();
      router.push('/login');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 flex items-center justify-center">
        <p className="text-slate-400 text-sm">Memuat profil...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-24">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header Navigation */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-white dark:bg-slate-900 p-2.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
              Profil Saya
            </h1>
            </div>
        </div>

        {/* Card Informas User */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold text-xl border border-blue-200 dark:border-blue-800">
            {userEmail.charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <ShieldCheck size={14} />
              <span>Akun Terverifikasi</span>
            </div>
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5">
              {userEmail}
            </h2>
            <p className="text-xs text-slate-400">Pengguna Study Buddy</p>
          </div>
        </div>

        {/* Section Pengaturan Tampilan */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Pengaturan Tampilan
          </h3>

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Tema
                </p>
                <p className="text-xs text-slate-400">
                  {isDarkMode ? 'Menggunakan tema gelap' : 'Menggunakan tema terang'}
                </p>
              </div>
            </div>

            {/* Toggle Switch */}
            <button
              onClick={handleToggleDarkMode}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                isDarkMode ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                  isDarkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Section Tentang Aplikasi */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Informasi Aplikasi
          </h3>

          <div className="flex items-center justify-between py-1 text-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Info size={20} />
              </div>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Versi Aplikasi
              </span>
            </div>
            <span className="text-xs font-bold bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 px-3 py-1 rounded-full border border-blue-100 dark:border-blue-900">
              v2.0.0
            </span>
          </div>
        </div>

        {/* Tombol Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-4 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition"
        >
          <LogOut size={18} />
          <span>Keluar / Logout</span>
        </button>
      </div>
    </main>
  );
}