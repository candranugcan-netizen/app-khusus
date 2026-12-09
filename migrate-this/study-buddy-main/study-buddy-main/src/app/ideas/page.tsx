'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ComboboxInput from '@/components/ComboboxInput';
import CustomFilterSelect from '@/components/CustomFilterSelect';
import {
  Lightbulb,
  Plus,
  Trash2,
  Edit3,
  X,
  Check,
  ArrowLeft,
  Tag,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface IdeaItem {
  id: string;
  title: string;
  content: string;
  category?: string;
}

export default function IdeasPage() {
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State Form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Filter & Paginasi
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6; // Grid 3 kolom, ideal kelipatan 3 (6, 9, 12)

  const router = useRouter();

  // 1. Ambil Data Ide
  const fetchIdeas = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('ideas')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Gagal mengambil ide:', error);
    } else {
      setIdeas(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchIdeas();
  }, []);

  // 2. Ekstraksi Kategori Unik
  const categoriesList = useMemo(() => {
    const cats = ideas
      .map((item) => item.category?.trim())
      .filter((c): c is string => Boolean(c));
    return ['Semua', ...Array.from(new Set(cats))];
  }, [ideas]);

  // 3. Logika Filter & Search
  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        (idea.title || '').toLowerCase().includes(searchLower) ||
        (idea.content || '').toLowerCase().includes(searchLower);

      const matchesCategory =
        selectedCategory === 'Semua' || idea.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [ideas, search, selectedCategory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory]);

  // 4. Logika Paginasi
  const totalPages = Math.max(1, Math.ceil(filteredIdeas.length / itemsPerPage));
  
  const paginatedIdeas = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredIdeas.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredIdeas, currentPage]);

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  };

  // 5. Submit Ide Baru / Update
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setIsSubmitting(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const payload = {
      title: title.trim(),
      content: content.trim(),
      category: category.trim() || 'Umum',
    };

    if (editingId) {
      const { error } = await supabase.from('ideas').update(payload).eq('id', editingId);
      if (error) alert(`Gagal update: ${error.message}`);
      else {
        resetForm();
        fetchIdeas();
      }
    } else {
      const { error } = await supabase.from('ideas').insert([{ ...payload, user_id: session.user.id }]);
      if (error) alert(`Gagal menambah: ${error.message}`);
      else {
        resetForm();
        fetchIdeas();
      }
    }
    setIsSubmitting(false);
  };

  const handleEdit = (item: IdeaItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category || '');
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Yakin ingin membuang ide ini?')) {
      const { error } = await supabase.from('ideas').delete().eq('id', id);
      if (!error) {
        setIdeas((prev) => prev.filter((i) => i.id !== id));
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setCategory('');
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-28">
      <div className="mx-auto max-w-5xl space-y-6">
        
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
                <Lightbulb className="text-amber-500" size={24} />
                Ideas Box
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-600 transition"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            <span className="hidden sm:inline">{showForm ? 'Batal' : 'Tulis Ide'}</span>
          </button>
        </div>

        {/* FORM QUICK ADD */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-5 shadow-sm space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <input
                  type="text"
                  required
                  placeholder="Ringkasan Ide (mis: Bisnis Angkringan)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 dark:border-amber-900/50 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Kategori (mis: Bisnis)"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 dark:border-amber-900/50 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <textarea
                required
                rows={4}
                placeholder="Jabarkan ide Anda di sini sebelum hilang dari ingatan..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-xl border border-amber-200 dark:border-amber-900/50 bg-white dark:bg-slate-900 p-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-600 transition disabled:opacity-50"
              >
                <Check size={16} />
                {isSubmitting ? 'Menyimpan...' : editingId ? 'Update Ide' : 'Simpan Ide'}
              </button>
            </div>
          </form>
        )}

        {/* FILTER & PENCARIAN */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari ide..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
          {/* <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-48 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none capitalize"
          >
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select> */}

          <CustomFilterSelect
                          label="Kategori Ide"
                          value={selectedCategory}
                          onChange={setSelectedCategory}
                          options={categoriesList}
                        />
        </div>

        {/* GRID IDEAS (Sticky Notes Style) */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Memuat kotak ide...</div>
        ) : filteredIdeas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400 text-sm">
            Belum ada ide yang tercatat. Yuk, tulis sesuatu! 💡
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {paginatedIdeas.map((idea) => (
                <div
                  key={idea.id}
                  className="flex flex-col justify-between rounded-2xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/30 dark:bg-amber-950/10 p-5 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base leading-tight">
                        {idea.title}
                      </h3>
                      {idea.category && (
                        <span className="flex items-center gap-1 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                          <Tag size={10} />
                          {idea.category}
                        </span>
                      )}
                    </div>
                    
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {idea.content}
                    </p>
                  </div>

                  <div className="mt-4 flex justify-end items-center gap-1 border-t border-amber-100 dark:border-amber-900/30 pt-3">
                    <button
                      onClick={() => handleEdit(idea)}
                      className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg transition"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(idea.id)}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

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
                          ? 'bg-amber-500 text-white shadow-sm'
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