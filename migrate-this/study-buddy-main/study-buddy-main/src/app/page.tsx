'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  Mic,
  MessageSquare,
  User,
  Sparkles,
  Shuffle,
  Quote as QuoteIcon,
  ChevronRight,
  Plus, ListTodo, Lightbulb
} from 'lucide-react';

interface QuoteItem {
  id?: string;
  quote_text: string;
  source?: string;
  category?: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ books: 0, kajian: 0, quotes: 0, todos: 0, ideas: 0 });
  const [greeting, setGreeting] = useState('');
  
  // State untuk Fitur Random Quote
  const [allQuotes, setAllQuotes] = useState<QuoteItem[]>([]);
  const [currentQuote, setCurrentQuote] = useState<QuoteItem | null>(null);

  const router = useRouter();

  // Kutipan Cadangan (Fallback jika database quote masih kosong)
  const defaultQuotes: QuoteItem[] = [
    {
      quote_text: 'Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah akan mudahkan baginya jalan menuju surga.',
      source: 'HR. Muslim',
      category: 'Motivasi Belajar',
    },
    {
      quote_text: 'Ilmu itu seperti hewan buruan, dan tulisan adalah pengikatnya. Ikatlah buruanmu dengan tali yang kuat.',
      source: 'Imam Syafi\'i',
      category: 'Nasihat Ulama',
    },
    {
      quote_text: 'Menuntut ilmu adalah taqwa. Menyampaikannya adalah ibadah. Mengulangnya adalah tasbih.',
      source: 'Mu\'adz bin Jabal',
      category: 'Keutamaan Ilmu',
    },
  ];

  useEffect(() => {
    const fetchData = async () => {
      // 1. Cek User Session
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setUser(session.user);

      // 2. Tentukan Ucapan Waktu (Pagi / Siang / Sore / Malam)
      const hour = new Date().getHours();
      if (hour >= 3 && hour < 11) setGreeting('Selamat Pagi');
      else if (hour >= 11 && hour < 15) setGreeting('Selamat Siang');
      else if (hour >= 15 && hour < 18) setGreeting('Selamat Sore');
      else setGreeting('Selamat Malam');

      // 3. Ambil Statistik Data
      const [booksRes, kajianRes, quotesRes, todosRes, ideasRes] = await Promise.all([
        supabase.from('books').select('id', { count: 'exact', head: true }),
        supabase.from('kajian').select('id', { count: 'exact', head: true }),
        supabase.from('quotes').select('id', { count: 'exact', head: true }),
        supabase.from('todos').select('id', { count: 'exact', head: true }),
        supabase.from('ideas').select('id', { count: 'exact', head: true }),
      ]);

      setStats({
        books: booksRes.count || 0,
        kajian: kajianRes.count || 0,
        quotes: quotesRes.count || 0,
        todos: todosRes.count || 0,
        ideas: ideasRes.count || 0,
      });

      // 4. Ambil Koleksi Quote untuk Fitur Random Quote
      const { data: quotesData } = await supabase
        .from('quotes')
        .select('id, quote_text, source, category');

      if (quotesData && quotesData.length > 0) {
        setAllQuotes(quotesData);
        pickRandomQuote(quotesData);
      } else {
        setAllQuotes(defaultQuotes);
        pickRandomQuote(defaultQuotes);
      }

      setLoading(false);
    };

    fetchData();
  }, [router]);

  // Fungsi Mengacak Quote
  const pickRandomQuote = (sourceList: QuoteItem[]) => {
    if (sourceList.length === 0) return;
    const randomIndex = Math.floor(Math.random() * sourceList.length);
    setCurrentQuote(sourceList[randomIndex]);
  };

  const handleShuffleQuote = () => {
    pickRandomQuote(allQuotes.length > 0 ? allQuotes : defaultQuotes);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  // Mengambil nama depan dari email
  const userName = user?.email ? user.email.split('@')[0] : 'Sahabat';

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-28">
      <div className="mx-auto max-w-4xl space-y-6">
        
        {/* Header Atas: Branding & Tombol Profil */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white font-black text-lg shadow-md shadow-blue-500/20">
              SB
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                Study Buddy
              </h1>
              <p className="text-xs text-slate-400">Teman Belajar Istiqomah</p>
            </div>
          </div>

          <Link
            href="/profile"
            className="flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-sm"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold text-xs">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-semibold capitalize hidden sm:inline">{userName}</span>
          </Link>
        </div>

        {/* Banner Sapaan & Semangat */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 p-6 text-white shadow-xl shadow-blue-500/10">
          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-md">
              <Sparkles size={14} className="text-amber-300" />
              <span>{greeting}</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
              Kembali Belajar, <span className="capitalize">{userName}</span>!
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 max-w-lg leading-relaxed opacity-90">
              Kelola catatan buku, rekaman kajian, dan inspirasi kata mutiara Anda dalam satu tempat.
            </p>
          </div>

          {/* Dekorasi Aksen Transparan */}
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
        </section>

        {/* FITUR BARU: Random Quote Widget */}
        {currentQuote && (
          <section className="rounded-3xl border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/50 dark:bg-slate-900/80 p-5 shadow-sm backdrop-blur-sm relative transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                <QuoteIcon size={16} />
                <span>Pengingat Hari Ini</span>
              </div>

              {/* Tombol Acak Quote */}
              <button
                onClick={handleShuffleQuote}
                className="flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-3 py-1.5 text-xs font-semibold hover:bg-amber-200 dark:hover:bg-amber-900 transition"
                title="Acak Kutipan"
              >
                <Shuffle size={13} />
                <span>Acak Quote</span>
              </button>
            </div>

            <blockquote className="text-sm md:text-base font-medium text-slate-800 dark:text-slate-200 italic leading-relaxed">
              "{currentQuote.quote_text}"
            </blockquote>

            <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-amber-200/40 dark:border-slate-800">
              <span className="font-bold text-amber-800 dark:text-amber-400">
                — {currentQuote.source || 'Anonim'}
              </span>
              {currentQuote.category && (
                <span className="bg-amber-100/80 dark:bg-slate-800 text-amber-800 dark:text-slate-300 px-2.5 py-0.5 rounded-full font-medium text-[11px]">
                  {currentQuote.category}
                </span>
              )}
            </div>
          </section>
        )}

        {/* Ringkasan Aktivitas (Stat Kartu yang Lebih Ekspresif & Klik-able) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Ringkasan Aktivitas
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3 md:gap-4">
            
            {/* Stat Buku */}
            <Link
              href="/books"
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center shadow-sm hover:border-emerald-500/50 hover:shadow-md transition"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                <BookOpen size={22} />
              </div>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {stats.books}
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Buku</p>
            </Link>

            {/* Stat Kajian */}
            <Link
              href="/kajian"
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center shadow-sm hover:border-violet-500/50 hover:shadow-md transition"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 group-hover:scale-110 transition-transform">
                <Mic size={22} />
              </div>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {stats.kajian}
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Kajian</p>
            </Link>

            {/* Stat Quotes */}
            <Link
              href="/quotes"
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center shadow-sm hover:border-amber-500/50 hover:shadow-md transition"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                <MessageSquare size={22} />
              </div>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {stats.quotes}
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Kutipan</p>
            </Link>

            {/* Menu Todo List */}
          <Link
            href="/todos"
            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center shadow-sm hover:border-amber-500/50 hover:shadow-md transition"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                <ListTodo size={22} />
              </div>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {stats.todos}
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Todo</p>
          </Link>

          {/* Menu Ideas Box */}
          <Link
            href="/ideas"
            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center shadow-sm hover:border-amber-500/50 hover:shadow-md transition"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                <Lightbulb size={22} />
              </div>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {stats.ideas}
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Ideas</p>
          </Link>

          </div>
        </section>

        {/* Pintasan Akses Cepat */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Akses Cepat
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/kajian"
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-500 transition shadow-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <Plus size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Tambah Catatan Kajian</h3>
                  <p className="text-xs text-slate-400">Simpan poin penting kajian terbaru</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/quotes"
              className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-blue-500 transition shadow-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                  <Plus size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Tambah Kutipan Baru</h3>
                  <p className="text-xs text-slate-400">Simpan kata mutiara pengunggah semangat</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </section>

      </div>
 </main>
  );
}