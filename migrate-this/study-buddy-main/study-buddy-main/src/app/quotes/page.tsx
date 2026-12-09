'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ComboboxInput from '@/components/ComboboxInput';
import CustomFilterSelect from '@/components/CustomFilterSelect';
import {
  MessageSquare,
  Plus,
  Trash2,
  Edit3,
  X,
  Check,
  ArrowLeft,
  Search,
  Quote as QuoteIcon,
  Tag,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface QuoteItem {
  id: string;
  quote_text: string;
  source: string;
  category?: string;
}

export default function QuotesPage() {
  const [quotesList, setQuotesList] = useState<QuoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State Filter & Pencarian
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedSource, setSelectedSource] = useState<string>('Semua');

  // State Paginasi
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6; 

  // State Form Tambah / Edit
  const [quoteText, setQuoteText] = useState('');
  const [source, setSource] = useState('');
  const [category, setCategory] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const router = useRouter();

  // 1. Ambil Data Quote dari Supabase
  const fetchQuotes = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('quotes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Gagal mengambil data quote:', error);
    } else {
      setQuotesList(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  // 2. Ekstraksi Kategori & Sumber Unik untuk Dropdown Filter
  const categoriesList = useMemo(() => {
    const cats = quotesList
      .map((q) => q.category?.trim())
      .filter((c): c is string => Boolean(c));
    return ['Semua', ...Array.from(new Set(cats))];
  }, [quotesList]);

  const sourcesList = useMemo(() => {
    const srcs = quotesList
      .map((q) => q.source?.trim())
      .filter((s): s is string => Boolean(s));
    return ['Semua', ...Array.from(new Set(srcs))];
  }, [quotesList]);

  // List opsi untuk Combobox (tanpa "Semua")
  const availableCategories = useMemo(() => categoriesList.filter(c => c !== 'Semua'), [categoriesList]);
  const availableSources = useMemo(() => sourcesList.filter(s => s !== 'Semua'), [sourcesList]);

  // 3. Logika Filter (Search + Kategori + Sumber)
  const filteredQuotes = useMemo(() => {
    return quotesList.filter((q) => {
      const searchLower = search.toLowerCase();
      const text = (q.quote_text || '').toLowerCase();
      const src = (q.source || '').toLowerCase();
      const cat = (q.category || '').toLowerCase();

      const matchesSearch =
        text.includes(searchLower) ||
        src.includes(searchLower) ||
        cat.includes(searchLower);

      const matchesCategory =
        selectedCategory === 'Semua' || q.category === selectedCategory;

      const matchesSource =
        selectedSource === 'Semua' || q.source === selectedSource;

      return matchesSearch && matchesCategory && matchesSource;
    });
  }, [quotesList, search, selectedCategory, selectedSource]);

  // Otomatis Kembali ke Halaman 1 jika Filter / Pencarian Berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, selectedSource]);

  // 4. Logika Paginasi Data
  const totalPages = Math.max(1, Math.ceil(filteredQuotes.length / itemsPerPage));

  const paginatedQuotes = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredQuotes.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredQuotes, currentPage]);

  // Reset Semua Filter
  const handleResetFilter = () => {
    setSearch('');
    setSelectedCategory('Semua');
    setSelectedSource('Semua');
    setCurrentPage(1);
  };

  // Submit Data (Tambah Baru / Edit)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim()) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const payload = {
      quote_text: quoteText.trim(),
      source: source.trim() || null,
      category: category.trim() || null,
    };

    if (editingId) {
      const { error } = await supabase
        .from('quotes')
        .update(payload)
        .eq('id', editingId);

      if (!error) {
        resetForm();
        fetchQuotes();
      }
    } else {
      const { error } = await supabase.from('quotes').insert([
        {
          ...payload,
          user_id: session.user.id,
        },
      ]);

      if (!error) {
        resetForm();
        fetchQuotes();
      }
    }
  };

  const handleEdit = (item: QuoteItem) => {
    setEditingId(item.id);
    setQuoteText(item.quote_text || '');
    setSource(item.source || '');
    setCategory(item.category || '');
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus quote ini?')) {
      const { error } = await supabase.from('quotes').delete().eq('id', id);
      if (!error) {
        setQuotesList((prev) => prev.filter((q) => q.id !== id));
      }
    }
  };

  const resetForm = () => {
    setQuoteText('');
    setSource('');
    setCategory('');
    setEditingId(null);
    setShowForm(false);
  };

  const isFilterActive =
    search !== '' || selectedCategory !== 'Semua' || selectedSource !== 'Semua';

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-28">
      <div className="mx-auto max-w-4xl space-y-6">
        
        {/* Header Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-white dark:bg-slate-900 p-2.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <MessageSquare className="text-blue-600 dark:text-blue-400" size={24} />
                Kutipan Pilihan
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            <span className="hidden sm:inline">{showForm ? 'Batal' : 'Tambah Quote'}</span>
          </button>
        </div>

        {/* Form Tambah / Edit */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-md space-y-4 transition-all"
          >
            <h2 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {editingId ? '✏️ Edit Quote' : '➕ Tambah Quote Baru'}
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Isi Kutipan / Quote *</label>
              <textarea
                rows={3}
                required
                placeholder="Misal: Ilmu itu seperti hewan buruan, dan tulisan adalah pengikatnya."
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ComboboxInput
                label="Sumber / Tokoh / Buku"
                value={source}
                onChange={setSource}
                options={availableSources}
                placeholder="Misal: Imam Syafi'i"
              />

              <ComboboxInput
                label="Kategori / Topik (Opsional)"
                value={category}
                onChange={setCategory}
                options={availableCategories}
                placeholder="Misal: Motivasi / Belajar / Adab"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
              >
                <Check size={16} />
                {editingId ? 'Simpan Perubahan' : 'Tambah'}
              </button>
            </div>
          </form>
        )}

        {/* SECTION FILTER & PENCARIAN */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Cari quote berdasarkan kata kunci, sumber, atau kategori..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {isFilterActive && (
              <button
                onClick={handleResetFilter}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-xl transition border border-rose-200 dark:border-rose-900/50"
              >
                <RotateCcw size={14} />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <CustomFilterSelect
              label="Kategori / Topik"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoriesList}
            />

            <CustomFilterSelect
              label="Sumber / Tokoh"
              value={selectedSource}
              onChange={setSelectedSource}
              options={sourcesList}
            />
          </div>
        </div>

        {/* Informasion Jumlah Data */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>
            Menampilkan <b>{paginatedQuotes.length}</b> dari <b>{filteredQuotes.length}</b> quote
          </span>
          <span>
            Halaman <b>{currentPage}</b> dari <b>{totalPages}</b>
          </span>
        </div>

        {/* List Quotes */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Memuat koleksi quote...</div>
        ) : filteredQuotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400">
            {isFilterActive
              ? 'Tidak ada quote yang sesuai dengan kriteria filter Anda.'
              : 'Belum ada quote pilihan yang tersimpan.'}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedQuotes.map((item) => (
                <div
                  key={item.id}
                  className="relative flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:border-blue-500/50 transition"
                >
                  <div>
                    <QuoteIcon size={32} className="text-blue-500/20 dark:text-blue-400/20 mb-2" />
                    <p className="text-sm md:text-base font-medium text-slate-700 dark:text-slate-200 italic leading-relaxed">
                      "{item.quote_text}"
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        — {item.source || 'Anonim'}
                      </span>

                      {item.category && (
                        <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-lg text-[11px]">
                          <Tag size={12} />
                          {item.category}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tombol Aksi */}
                  <div className="mt-5 flex justify-end items-center gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                    <button
                      onClick={() => handleEdit(item)}
                      className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleDelete(item.id)}
                      className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-700 px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    >
                      <Trash2 size={14} />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* NAVIGASI PAGINASI */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center gap-1 px-2 sm:px-3 py-2 h-9 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft size={16} />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                <div className="flex items-center gap-1 flex-wrap justify-center">
                  {getVisiblePages(currentPage, totalPages).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 w-9 text-xs font-bold rounded-xl transition ${
                        currentPage === page
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center gap-1 px-2 sm:px-3 py-2 h-9 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <span className="hidden sm:inline">Selanjutnya</span>
                  <ChevronRight size={16} />
                </button>

              </div>
            )}
          </div>
        )}

      </div>
    </main>
  );
}