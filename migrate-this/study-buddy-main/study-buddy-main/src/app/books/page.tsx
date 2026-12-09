'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ComboboxInput from '@/components/ComboboxInput';
import CustomFilterSelect from '@/components/CustomFilterSelect';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit3,
  X,
  Check,
  ArrowLeft,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Filter,
  User,
} from 'lucide-react';

interface Book {
  id: string;
  title: string;
  author: string;
  status: string;
  progress_notes: string;
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // State Filter & Pencarian
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('Semua');
  const [selectedAuthor, setSelectedAuthor] = useState<string>('Semua');

  // State Paginasi
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6; 

  // State Form Tambah / Edit
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [status, setStatus] = useState('Wishlist');
  const [progress_notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const router = useRouter();

  // 1. Ambil Data Buku dari Supabase
  const fetchBooks = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('books')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Gagal mengambil data:', error);
    } else {
      setBooks(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  // 2. Ekstraksi Daftar Penulis Unik untuk Filter
  const authorsList = useMemo(() => {
    const authors = books
      .map((b) => b.author?.trim())
      .filter((a): a is string => Boolean(a));
    return ['Semua', ...Array.from(new Set(authors))];
  }, [books]);

  // List Penulis tanpa "Semua" untuk form input Combobox
  const availableAuthors = useMemo(() => authorsList.filter(a => a !== 'Semua'), [authorsList]);

  // Daftar Status untuk form (tanpa "Semua")
  const availableStatuses = ['Wishlist', 'Sedang Dibaca', 'Selesai'];

  // 3. Logika Filter (Kata Kunci, Status, dan Penulis)
  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        (b.title || '').toLowerCase().includes(searchLower) ||
        (b.author || '').toLowerCase().includes(searchLower) ||
        (b.progress_notes || '').toLowerCase().includes(searchLower);

      const matchesStatus =
        selectedStatus === 'Semua' || b.status === selectedStatus;

      const matchesAuthor =
        selectedAuthor === 'Semua' || b.author === selectedAuthor;

      return matchesSearch && matchesStatus && matchesAuthor;
    });
  }, [books, search, selectedStatus, selectedAuthor]);

  // Otomatis Kembali ke Halaman 1 jika Filter / Pencarian Berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedStatus, selectedAuthor]);

  // 4. Logika Paginasi Data
  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / itemsPerPage));

  const paginatedBooks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredBooks.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredBooks, currentPage]);

  // Reset Semua Filter
  const handleResetFilter = () => {
    setSearch('');
    setSelectedStatus('Semua');
    setSelectedAuthor('Semua');
    setCurrentPage(1);
  };

  // Simpan Data (Tambah Baru / Edit)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    if (editingId) {
      const { error } = await supabase
        .from('books')
        .update({ title, author, status, progress_notes })
        .eq('id', editingId);

      if (!error) {
        resetForm();
        fetchBooks();
      }
    } else {
      const { error } = await supabase
        .from('books')
        .insert([{ title, author, status, progress_notes, user_id: session.user.id }]);

      if (!error) {
        resetForm();
        fetchBooks();
      }
    }
  };

  const handleEdit = (book: Book) => {
    setEditingId(book.id);
    setTitle(book.title);
    setAuthor(book.author || '');
    setStatus(book.status || 'Wishlist');
    setNotes(book.progress_notes || '');
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus buku ini dari daftar?')) {
      const { error } = await supabase.from('books').delete().eq('id', id);
      if (!error) {
        setBooks((prev) => prev.filter((b) => b.id !== id));
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setAuthor('');
    setStatus('Wishlist');
    setNotes('');
    setEditingId(null);
    setShowForm(false);
  };

  const isFilterActive =
    search !== '' || selectedStatus !== 'Semua' || selectedAuthor !== 'Semua';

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
                <BookOpen className="text-blue-600 dark:text-blue-400" size={24} />
                Perpustakaan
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
            <span className="hidden sm:inline">{showForm ? 'Batal' : 'Tambah Buku'}</span>
          </button>
        </div>

        {/* Form Tambah / Edit */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-md space-y-4 transition-all"
          >
            <h2 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {editingId ? '✏️ Edit Buku' : '➕ Tambah Buku Baru'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Atomic Habits"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <ComboboxInput
                label="Penulis"
                value={author}
                onChange={setAuthor}
                options={availableAuthors}
                placeholder="Misal: James Clear"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Implementasi ComboboxInput untuk Status */}
              <CustomFilterSelect
                label="Status Bacaan"
                value={status}
                onChange={setStatus}
                options={availableStatuses}
              />

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Catatan Singkat</label>
                <input
                  type="text"
                  placeholder="Poin penting atau review singkat"
                  value={progress_notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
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
                placeholder="Cari buku berdasarkan judul, penulis, atau catatan..."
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
              label="Status Bacaan"
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={['Semua', 'Wishlist', 'Sedang Dibaca', 'Selesai']}
            />

            <CustomFilterSelect
              label="Penulis"
              value={selectedAuthor}
              onChange={setSelectedAuthor}
              options={authorsList}
            />
          </div>
        </div>

        {/* Informasion Jumlah Data */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>
            Menampilkan <b>{paginatedBooks.length}</b> dari <b>{filteredBooks.length}</b> buku
          </span>
          <span>
            Halaman <b>{currentPage}</b> dari <b>{totalPages}</b>
          </span>
        </div>

        {/* List Buku */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Memuat buku...</div>
        ) : filteredBooks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400">
            {isFilterActive
              ? 'Tidak ada buku yang sesuai dengan kriteria filter Anda.'
              : 'Belum ada buku di perpustakaan Anda.'}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedBooks.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-blue-500/50 transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">{book.title}</h3>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                          book.status === 'Selesai'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                            : book.status === 'Sedang Dibaca'
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                        }`}
                      >
                        {book.status}
                      </span>
                    </div>

                    {book.author && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                        <User size={12} className="text-blue-500" />
                        <span>Oleh: {book.author}</span>
                      </p>
                    )}

                    {book.progress_notes && (
                      <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed whitespace-pre-line">
                        "{book.progress_notes}"
                      </p>
                    )}
                  </div>

                  {/* Tombol Aksi (Edit & Hapus) */}
                  <div className="mt-4 flex justify-end items-center gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                    <button
                      onClick={() => handleEdit(book)}
                      className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleDelete(book.id)}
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