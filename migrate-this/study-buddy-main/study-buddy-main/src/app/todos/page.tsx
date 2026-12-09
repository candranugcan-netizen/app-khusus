'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ListTodo,
  Plus,
  Trash2,
  X,
  Check,
  ArrowLeft,
  Circle,
  CheckCircle2,
  Calendar,
  AlignLeft,
  ChevronLeft, // Tambahan untuk Paginasi
  ChevronRight // Tambahan untuk Paginasi
} from 'lucide-react';

interface TodoItem {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'completed';
  date?: string;
}

export default function TodosPage() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State Form
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Filter & Paginasi
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8; // Jumlah tugas per halaman

  const router = useRouter();

  // 1. Ambil Data Todo
  const fetchTodos = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('date', { ascending: true, nullsLast: true })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Gagal mengambil data todo:', error);
    } else {
      setTodos(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  // 2. Logika Filter
  const filteredTodos = useMemo(() => {
    return todos.filter((todo) => {
      if (filter === 'all') return true;
      return todo.status === filter;
    });
  }, [todos, filter]);

  // Otomatis kembali ke halaman 1 jika filter berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  // 3. Logika Paginasi
  const totalPages = Math.max(1, Math.ceil(filteredTodos.length / itemsPerPage));
  
  const paginatedTodos = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTodos.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTodos, currentPage]);

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  };

  // 4. Submit Todo Baru
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSubmitting(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      date: date || null,
      status: 'pending',
      user_id: session.user.id,
    };

    const { error } = await supabase.from('todos').insert([payload]);

    if (error) {
      console.error('Error Insert:', error);
      alert(`Gagal menambah tugas: ${error.message}`);
    } else {
      resetForm();
      fetchTodos();
    }
    setIsSubmitting(false);
  };

  // 5. Toggle Status (Centang Selesai / Belum)
  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    
    // Update UI secara optimis
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, status: newStatus } : todo))
    );

    const { error } = await supabase
      .from('todos')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      console.error('Gagal update status:', error);
      fetchTodos();
    }
  };

  // 6. Hapus Todo
  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus tugas ini?')) {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (!error) {
        setTodos((prev) => prev.filter((t) => t.id !== id));
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDate('');
    setShowForm(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-28">
      <div className="mx-auto max-w-3xl space-y-6">
        
        {/* HEADER */}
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
                <ListTodo className="text-emerald-600 dark:text-emerald-400" size={24} />
                Todo List
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            <span className="hidden sm:inline">{showForm ? 'Batal' : 'Tambah Tugas'}</span>
          </button>
        </div>

        {/* FORM TAMBAH TODO */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-emerald-100 dark:border-emerald-900/50 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Nama Tugas *</label>
              <input
                type="text"
                required
                placeholder="Apa yang ingin Anda kerjakan?"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tanggal (Opsional)</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Keterangan Tambahan</label>
              <textarea
                rows={2}
                placeholder="Catatan detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
              >
                <Check size={16} />
                {isSubmitting ? 'Menyimpan...' : 'Simpan Tugas'}
              </button>
            </div>
          </form>
        )}

        {/* TAB FILTER STATUS */}
        <div className="flex p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl overflow-x-auto hide-scrollbar">
          {(['all', 'pending', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 min-w-[100px] text-xs font-semibold py-2 px-4 rounded-lg transition text-center capitalize ${
                filter === f
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {f === 'all' ? 'Semua' : f === 'pending' ? 'Belum Selesai' : 'Selesai'}
            </button>
          ))}
        </div>

        {/* INFORMASI JUMLAH & HALAMAN */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>
            Menampilkan <b>{paginatedTodos.length}</b> dari <b>{filteredTodos.length}</b> tugas
          </span>
          {totalPages > 0 && (
            <span>
              Halaman <b>{currentPage}</b> dari <b>{totalPages}</b>
            </span>
          )}
        </div>

        {/* DAFTAR TODO */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Memuat tugas...</div>
        ) : filteredTodos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400 text-sm">
            Tidak ada tugas di kategori ini. Santai dulu! ☕
          </div>
        ) : (
          <div className="space-y-3">
            {paginatedTodos.map((todo) => {
              const isDone = todo.status === 'completed';
              return (
                <div
                  key={todo.id}
                  className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                    isDone
                      ? 'bg-slate-50/50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800/50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-sm'
                  }`}
                >
                  <button
                    onClick={() => toggleStatus(todo.id, todo.status)}
                    className="mt-0.5 flex-shrink-0 text-slate-400 hover:text-emerald-500 transition"
                  >
                    {isDone ? (
                      <CheckCircle2 size={22} className="text-emerald-500" />
                    ) : (
                      <Circle size={22} />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <h3
                      className={`text-sm font-semibold truncate ${
                        isDone
                          ? 'text-slate-400 dark:text-slate-500 line-through'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {todo.title}
                    </h3>
                    
                    {todo.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                        <AlignLeft size={14} className="flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{todo.description}</span>
                      </p>
                    )}

                    {todo.date && (
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 w-fit px-2 py-0.5 rounded-md">
                        <Calendar size={12} />
                        {todo.date}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleDelete(todo.id)}
                    className="flex-shrink-0 p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}

            {/* NAVIGASI PAGINASI RESPONSIP */}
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
                          ? 'bg-emerald-600 text-white shadow-sm'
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