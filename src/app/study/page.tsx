"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, CheckSquare, Lightbulb, Mic, Plus, Quote as QuoteIcon, Square, StickyNote, Trash2 } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ModuleHeader from "@/components/ModuleHeader";
import SegmentedTabs from "@/components/SegmentedTabs";
import { createClient } from "@/lib/supabase/client";
import { formatDateId, getTodayIsoDate } from "@/lib/format";
import type { Book, Kajian, Note, Quote } from "@/types/database";

type StudyTab = "books" | "kajian" | "quotes" | "notes";

const TABS: { id: StudyTab; label: string }[] = [
  { id: "books", label: "Buku" },
  { id: "kajian", label: "Kajian" },
  { id: "quotes", label: "Quotes" },
  { id: "notes", label: "Note" },
];

function StudyContent() {
  const [activeTab, setActiveTab] = useState<StudyTab>("books");
  const [books, setBooks] = useState<Book[]>([]);
  const [kajianList, setKajianList] = useState<Kajian[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteFilter, setNoteFilter] = useState<"all" | "todo" | "idea">("all");

  // Book form
  const [bTitle, setBTitle] = useState("");
  const [bAuthor, setBAuthor] = useState("");
  const [bTotal, setBTotal] = useState("200");

  // Kajian form
  const [kTitle, setKTitle] = useState("");
  const [kUstadz, setKUstadz] = useState("");
  const [kDate, setKDate] = useState(getTodayIsoDate());
  const [kSummary, setKSummary] = useState("");

  // Quote form
  const [qText, setQText] = useState("");
  const [qSource, setQSource] = useState("");
  const [qCategory, setQCategory] = useState("Umum");

  // Unified Note form (Todo or Idea)
  const [nType, setNType] = useState<Note["note_type"]>("todo");
  const [nTitle, setNTitle] = useState("");
  const [nContent, setNContent] = useState("");
  const [nCategory, setNCategory] = useState("Umum");
  const [nPriority, setNPriority] = useState<Note["priority"]>("medium");

  const loadAll = useCallback(async () => {
    const supabase = createClient();
    const [bRes, kRes, qRes, nRes] = await Promise.all([
      supabase.from("books").select("*").order("created_at", { ascending: false }),
      supabase.from("kajian").select("*").order("tanggal", { ascending: false }),
      supabase.from("quotes").select("*").order("created_at", { ascending: false }),
      supabase
        .from("notes")
        .select("*")
        .order("is_done", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    setBooks((bRes.data as Book[]) ?? []);
    setKajianList((kRes.data as Kajian[]) ?? []);
    setQuotes((qRes.data as Quote[]) ?? []);
    setNotes((nRes.data as Note[]) ?? []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    const supabase = createClient();
    await supabase.from("books").insert({
      title: bTitle.trim(),
      author: bAuthor.trim(),
      total_pages: Number(bTotal) || 100,
      status: "Sedang Baca",
    });
    setBTitle("");
    setBAuthor("");
    loadAll();
  };

  const handleAdvanceBook = async (book: Book) => {
    const nextPage = Math.min(book.total_pages, book.current_page + 10);
    const nextStatus = nextPage >= book.total_pages ? "Selesai" : "Sedang Baca";
    const supabase = createClient();
    await supabase
      .from("books")
      .update({ current_page: nextPage, status: nextStatus })
      .eq("id", book.id);
    loadAll();
  };

  const handleAddKajian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kTitle.trim()) return;
    const supabase = createClient();
    await supabase.from("kajian").insert({
      title: kTitle.trim(),
      ustadz: kUstadz.trim(),
      tanggal: kDate,
      summary: kSummary.trim(),
    });
    setKTitle("");
    setKUstadz("");
    setKSummary("");
    loadAll();
  };

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) return;
    const supabase = createClient();
    await supabase.from("quotes").insert({
      quote_text: qText.trim(),
      source: qSource.trim(),
      category: qCategory.trim() || "Umum",
    });
    setQText("");
    setQSource("");
    loadAll();
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim()) return;
    const supabase = createClient();
    await supabase.from("notes").insert({
      title: nTitle.trim(),
      content: nContent.trim(),
      note_type: nType,
      priority: nPriority,
      category: nCategory.trim() || "Umum",
    });
    setNTitle("");
    setNContent("");
    loadAll();
  };

  const handleToggleNote = async (note: Note) => {
    const supabase = createClient();
    await supabase.from("notes").update({ is_done: !note.is_done }).eq("id", note.id);
    loadAll();
  };

  const handleDelete = async (table: "books" | "kajian" | "quotes" | "notes", id: string) => {
    const supabase = createClient();
    await supabase.from(table).delete().eq("id", id);
    loadAll();
  };

  const todoNotes = notes.filter((n) => n.note_type === "todo");
  const filteredNotes =
    noteFilter === "all" ? notes : notes.filter((n) => n.note_type === noteFilter);

  return (
    <div>
      <ModuleHeader
        title="Belajar & Produktivitas"
        subtitle="Progres buku, kajian, kutipan, dan catatan"
      />

      <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
        {/* Hero Summary Strip */}
        <section className="card-hero p-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#F6F8FC] p-3">
            <p className="text-lg font-bold font-mono text-[#1456D8]">{books.length}</p>
            <p className="text-[11px] font-medium text-slate-600">Buku</p>
          </div>
          <div className="rounded-xl bg-[#F6F8FC] p-3">
            <p className="text-lg font-bold font-mono text-[#1456D8]">{kajianList.length}</p>
            <p className="text-[11px] font-medium text-slate-600">Kajian</p>
          </div>
          <div className="rounded-xl bg-[#F6F8FC] p-3">
            <p className="text-lg font-bold font-mono text-[#1456D8]">{notes.length}</p>
            <p className="text-[11px] font-medium text-slate-600">
              Note ({todoNotes.filter((t) => !t.is_done).length} aktif)
            </p>
          </div>
        </section>

        <SegmentedTabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* TAB: BUKU */}
      {activeTab === "books" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddBook}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-700" />
              Tambah Buku
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="Judul buku"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={bAuthor}
                onChange={(e) => setBAuthor(e.target.value)}
                placeholder="Penulis"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                min={1}
                value={bTotal}
                onChange={(e) => setBTotal(e.target.value)}
                placeholder="Total halaman"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Buku
            </button>
          </form>

          <div className="space-y-3">
            {books.map((b) => {
              const pct = Math.min(
                100,
                Math.round((b.current_page / Math.max(1, b.total_pages)) * 100)
              );
              return (
                <div
                  key={b.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800">
                        {b.status}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{b.title}</p>
                      {b.author && <p className="text-xs text-slate-500">{b.author}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label="Hapus buku"
                      onClick={() => handleDelete("books", b.id)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="w-full h-2 rounded-full bg-blue-100 overflow-hidden">
                    <div className="h-full bg-blue-700 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600 font-mono">
                      Hal {b.current_page} / {b.total_pages} ({pct}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdvanceBook(b)}
                      className="min-h-[36px] px-3 rounded-lg bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100"
                    >
                      +10 Halaman
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: KAJIAN */}
      {activeTab === "kajian" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddKajian}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Mic className="w-4 h-4 text-blue-700" />
              Catat Ringkasan Kajian
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={kTitle}
                onChange={(e) => setKTitle(e.target.value)}
                placeholder="Tema kajian"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={kUstadz}
                onChange={(e) => setKUstadz(e.target.value)}
                placeholder="Pemateri / Ustadz"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="date"
                value={kDate}
                onChange={(e) => setKDate(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={kSummary}
              onChange={(e) => setKSummary(e.target.value)}
              placeholder="Poin-poin penting kajian..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Catatan Kajian
            </button>
          </form>

          <div className="space-y-3">
            {kajianList.map((k) => (
              <div key={k.id} className="rounded-2xl bg-white border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{k.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {k.ustadz || "Pemateri"} • {formatDateId(k.tanggal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus kajian"
                    onClick={() => handleDelete("kajian", k.id)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {k.summary && (
                  <p className="text-xs text-slate-700 mt-2.5 whitespace-pre-line leading-relaxed">
                    {k.summary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: QUOTES */}
      {activeTab === "quotes" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddQuote}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <QuoteIcon className="w-4 h-4 text-blue-700" />
              Simpan Kutipan
            </h2>
            <textarea
              rows={2}
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Isi kutipan..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={qSource}
                onChange={(e) => setQSource(e.target.value)}
                placeholder="Sumber / Penulis"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                placeholder="Kategori"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Tambah Kutipan
            </button>
          </form>

          <div className="space-y-3">
            {quotes.map((q) => (
              <div
                key={q.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <span className="text-[11px] font-semibold text-blue-700">{q.category}</span>
                  <p className="text-sm text-slate-800 mt-1">&ldquo;{q.quote_text}&rdquo;</p>
                  {q.source && <p className="text-xs text-slate-500 mt-1.5">— {q.source}</p>}
                </div>
                <button
                  type="button"
                  aria-label="Hapus kutipan"
                  onClick={() => handleDelete("quotes", q.id)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: NOTE (TODO & IDE) */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddNote}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-[#1456D8]" />
                Catatan Baru
              </h2>
              <div className="flex p-1 rounded-lg bg-[#F6F8FC] border border-slate-200 gap-1">
                {(
                  [
                    { id: "todo", label: "Todo" },
                    { id: "idea", label: "Ide" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNType(opt.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      nType === opt.id
                        ? "bg-[#1456D8] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              required
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder={nType === "todo" ? "Tugas yang perlu dilakukan..." : "Judul ide..."}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />

            <textarea
              rows={2}
              value={nContent}
              onChange={(e) => setNContent(e.target.value)}
              placeholder="Detail atau catatan tambahan (opsional)..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {nType === "todo" ? (
                <select
                  value={nPriority}
                  onChange={(e) => setNPriority(e.target.value as Note["priority"])}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="low">Prioritas Rendah</option>
                  <option value="medium">Prioritas Sedang</option>
                  <option value="high">Prioritas Tinggi</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={nCategory}
                  onChange={(e) => setNCategory(e.target.value)}
                  placeholder="Kategori (Umum, Proyek, Konten)"
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              )}
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#1456D8] hover:bg-[#0F46B5] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Note</span>
              </button>
            </div>
          </form>

          {/* Filter pills */}
          <div className="flex gap-2">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "todo", label: "Todo" },
                { id: "idea", label: "Ide" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setNoteFilter(f.id)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  noteFilter === f.id
                    ? "bg-[#1456D8] text-white border-[#1456D8]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 text-xs text-slate-600">
                Belum ada catatan.
              </div>
            ) : (
              filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {n.note_type === "todo" ? (
                      <button
                        type="button"
                        aria-label="Tandai selesai"
                        onClick={() => handleToggleNote(n)}
                        className="mt-0.5 text-slate-400 hover:text-[#1456D8] shrink-0"
                      >
                        {n.is_done ? (
                          <CheckSquare className="w-5 h-5 text-[#1456D8]" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    ) : (
                      <span className="mt-0.5 text-amber-500 shrink-0">
                        <Lightbulb className="w-5 h-5" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                            n.note_type === "todo"
                              ? "bg-blue-50 text-[#1456D8]"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {n.note_type === "todo" ? `Todo • ${n.priority}` : `Ide • ${n.category}`}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-semibold mt-1 ${
                          n.note_type === "todo" && n.is_done
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {n.title}
                      </p>
                      {n.content && (
                        <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">
                          {n.content}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Hapus catatan"
                    onClick={() => handleDelete("notes", n.id)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export default function StudyPage() {
  return <AuthGate>{() => <StudyContent />}</AuthGate>;
}
