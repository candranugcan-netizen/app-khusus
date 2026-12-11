"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Car,
  ChevronRight,
  Clock,
  Shuffle,
  Wallet,
} from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ModuleHeader from "@/components/ModuleHeader";
import ArcGauge from "@/components/ArcGauge";
import { createClient } from "@/lib/supabase/client";
import {
  evaluateOilStatus,
  formatDateId,
  formatRupiah,
  getCurrentMonthKey,
  getTodayIsoDate,
} from "@/lib/format";
import type { AttendanceLog, Quote, Transaction, Vehicle } from "@/types/database";

const FALLBACK_QUOTES: Pick<Quote, "quote_text" | "source" | "category">[] = [
  {
    quote_text:
      "Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah akan mudahkan baginya jalan menuju surga.",
    source: "HR. Muslim",
    category: "Motivasi Ilmu",
  },
  {
    quote_text: "Ikatlah ilmu dengan menuliskannya.",
    source: "Imam Syafi'i",
    category: "Adab Menuntut Ilmu",
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 3 && h < 11) return "Selamat Pagi";
  if (h >= 11 && h < 15) return "Selamat Siang";
  if (h >= 15 && h < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function DashboardContent() {
  const [loading, setLoading] = useState(true);
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthIncome, setMonthIncome] = useState(0);
  const [monthExpense, setMonthExpense] = useState(0);
  const [pendingPurifikasi, setPendingPurifikasi] = useState(0);
  const [todayAbsen, setTodayAbsen] = useState<AttendanceLog | null>(null);
  const [primaryVehicle, setPrimaryVehicle] = useState<Vehicle | null>(null);
  const [todoStats, setTodoStats] = useState({ done: 0, total: 0 });
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [quotes, setQuotes] =
    useState<Pick<Quote, "quote_text" | "source" | "category">[]>(FALLBACK_QUOTES);
  const [quoteIndex, setQuoteIndex] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const today = getTodayIsoDate();
    const monthStart = `${getCurrentMonthKey()}-01`;

    const [
      accRes,
      txMonthRes,
      recentTxRes,
      pendingPurRes,
      todayAbsenRes,
      vehiclesRes,
      todosRes,
      quotesRes,
    ] = await Promise.all([
      supabase.from("accounts").select("current_balance"),
      supabase
        .from("transactions")
        .select("type, amount")
        .gte("transaction_date", monthStart),
      supabase
        .from("transactions")
        .select("*")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("attendance_logs")
        .select("nominal_purifikasi")
        .eq("status_sedekah", "Belum"),
      supabase.from("attendance_logs").select("*").eq("tanggal", today).maybeSingle(),
      supabase.from("vehicles").select("*").order("created_at", { ascending: true }).limit(1),
      supabase.from("notes").select("note_type, is_done"),
      supabase.from("quotes").select("quote_text, source, category"),
    ]);

    const balance = (accRes.data ?? []).reduce((s, a) => s + Number(a.current_balance || 0), 0);
    setTotalBalance(balance);

    let inc = 0;
    let exp = 0;
    for (const row of txMonthRes.data ?? []) {
      if (row.type === "income") inc += Number(row.amount || 0);
      else exp += Number(row.amount || 0);
    }
    setMonthIncome(inc);
    setMonthExpense(exp);
    setRecentTx((recentTxRes.data as Transaction[]) ?? []);

    const purTotal = (pendingPurRes.data ?? []).reduce(
      (s, r) => s + Number(r.nominal_purifikasi || 0),
      0
    );
    setPendingPurifikasi(purTotal);
    setTodayAbsen((todayAbsenRes.data as AttendanceLog | null) ?? null);
    setPrimaryVehicle((vehiclesRes.data?.[0] as Vehicle | undefined) ?? null);

    const todos = (todosRes.data ?? []).filter((n) => n.note_type === "todo");
    setTodoStats({
      done: todos.filter((t) => t.is_done).length,
      total: todos.length,
    });

    if (quotesRes.data && quotesRes.data.length > 0) {
      setQuotes(quotesRes.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const oilStatus = primaryVehicle ? evaluateOilStatus(primaryVehicle) : null;
  const spendRatio =
    monthIncome > 0
      ? Math.min(100, Math.round((monthExpense / monthIncome) * 100))
      : monthExpense > 0
      ? 100
      : 0;
  const todoPercent =
    todoStats.total > 0 ? Math.round((todoStats.done / todoStats.total) * 100) : 0;
  const activeQuote = quotes[quoteIndex % quotes.length] ?? FALLBACK_QUOTES[0];

  return (
    <div>
      <ModuleHeader
        title={getGreeting()}
        subtitle={formatDateId(getTodayIsoDate())}
      />

      <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
        {/* Hero Overlapping Card: Arc Gauge + Quick Action Pills */}
        <section className="card-hero p-5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-slate-500">Total Saldo</span>
            <Link href="/finance" className="text-xs font-semibold text-[#1456D8] hover:underline">
              Detail Keuangan
            </Link>
          </div>

          <ArcGauge
            percent={spendRatio}
            label="Saldo Tersedia"
            valueText={loading ? "..." : formatRupiah(totalBalance)}
            subText={
              monthIncome > 0
                ? `${spendRatio}% terpakai bulan ini`
                : "Arus kas bulan ini"
            }
          />

          <div className="grid grid-cols-2 gap-2.5 mt-3">
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Masuk</p>
                <p className="text-xs font-bold font-mono text-slate-900 truncate">
                  {formatRupiah(monthIncome)}
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Keluar</p>
                <p className="text-xs font-bold font-mono text-slate-900 truncate">
                  {formatRupiah(monthExpense)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-3">
            <Link
              href="/finance"
              className="min-h-[44px] rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1456D8] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Wallet className="w-4 h-4" />
              <span>Catat Transaksi</span>
            </Link>
            <Link
              href="/purifikasi"
              className="min-h-[44px] rounded-xl bg-[#1456D8] hover:bg-[#0F46B5] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Clock className="w-4 h-4" />
              <span>Absensi Hari Ini</span>
            </Link>
          </div>
        </section>

        {/* 3 Module Quick Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/purifikasi"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 hover:border-[#1456D8]/40 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Purifikasi</p>
              <p className="text-sm font-bold font-mono text-slate-900 mt-1 truncate">
                {formatRupiah(pendingPurifikasi)}
              </p>
              <p className="text-[11px] text-[#1456D8] font-medium mt-0.5 truncate">
                {todayAbsen
                  ? todayAbsen.jam_pulang
                    ? `${todayAbsen.jam_masuk} - ${todayAbsen.jam_pulang}`
                    : `Masuk ${todayAbsen.jam_masuk}`
                  : "Belum absen"}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </Link>

          <Link
            href="/vehicle"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 hover:border-[#1456D8]/40 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                <Car className="w-3.5 h-3.5 text-[#1456D8]" />
                <span>Kendaraan</span>
              </p>
              <p className="text-sm font-bold text-slate-900 mt-1 truncate">
                {primaryVehicle ? primaryVehicle.nama_kendaraan : "Belum ada"}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {oilStatus
                  ? `Oli: ${oilStatus.status} (${Math.max(0, oilStatus.kmRemaining)} KM)`
                  : "Ketuk untuk tambah"}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </Link>

          <Link
            href="/study"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 hover:border-[#1456D8]/40 transition-colors flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-[#1456D8]" />
                <span>Belajar</span>
              </p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {todoStats.done}/{todoStats.total} Tugas ({todoPercent}%)
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">Buku, kajian & ide</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </Link>
        </section>

        {/* Transactions List (matching reference Transactions card rows) */}
        <section className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Transaksi Terbaru</h2>
            <Link href="/finance" className="text-xs font-semibold text-[#1456D8] hover:underline">
              Semua
            </Link>
          </div>
          {recentTx.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">Belum ada transaksi tercatat.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTx.map((tx) => (
                <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === "income"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-blue-50 text-[#1456D8]"
                      }`}
                    >
                      {tx.type === "income" ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.description || (tx.type === "income" ? "Pemasukan" : "Pengeluaran")}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateId(tx.transaction_date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold font-mono shrink-0 ${
                      tx.type === "income" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quote Card */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1456D8]">
              {activeQuote.category || "Kutipan"}
            </span>
            <button
              type="button"
              onClick={() => setQuoteIndex((i) => i + 1)}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-blue-50 hover:text-[#1456D8] inline-flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak</span>
            </button>
          </div>
          <p className="text-sm text-slate-800 leading-relaxed">
            &ldquo;{activeQuote.quote_text}&rdquo;
          </p>
          {activeQuote.source && (
            <p className="text-xs font-medium text-slate-500 mt-2">— {activeQuote.source}</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return <AuthGate>{() => <DashboardContent />}</AuthGate>;
}
