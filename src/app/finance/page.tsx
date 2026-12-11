"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  Wallet,
  TrendingUp,
} from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ModuleHeader from "@/components/ModuleHeader";
import SegmentedTabs from "@/components/SegmentedTabs";
import { createClient } from "@/lib/supabase/client";
import {
  formatDateId,
  formatMonthId,
  formatRupiah,
  getCurrentMonthKey,
  getTodayIsoDate,
} from "@/lib/format";
import type {
  Account,
  AccountType,
  Asset,
  Liability,
  Transaction,
  TransactionType,
} from "@/types/database";

type FinanceTab = "transaksi" | "rekening" | "networth";

const TABS: { id: FinanceTab; label: string }[] = [
  { id: "transaksi", label: "Transaksi" },
  { id: "rekening", label: "Rekening" },
  { id: "networth", label: "Net Worth" },
];

function FinanceContent() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("transaksi");
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [liabilities, setLiabilities] = useState<Liability[]>([]);

  // Form states
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [txAccountId, setTxAccountId] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");
  const [txDate, setTxDate] = useState(getTodayIsoDate());

  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState<AccountType>("bank");
  const [accBalance, setAccBalance] = useState("");

  const [assetName, setAssetName] = useState("");
  const [assetValue, setAssetValue] = useState("");
  const [liabilityName, setLiabilityName] = useState("");
  const [liabilityAmount, setLiabilityAmount] = useState("");

  const currentMonth = getCurrentMonthKey();

  const loadAll = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const [accRes, txRes, astRes, liaRes] = await Promise.all([
      supabase.from("accounts").select("*").order("created_at", { ascending: true }),
      supabase
        .from("transactions")
        .select("*")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(40),
      supabase.from("assets").select("*").order("created_at", { ascending: false }),
      supabase.from("liabilities").select("*").order("created_at", { ascending: false }),
    ]);

    const accList = (accRes.data as Account[]) ?? [];
    setAccounts(accList);
    if (accList.length > 0 && !txAccountId) {
      setTxAccountId(accList[0].id);
    }
    setTransactions((txRes.data as Transaction[]) ?? []);
    setAssets((astRes.data as Asset[]) ?? []);
    setLiabilities((liaRes.data as Liability[]) ?? []);
    setLoading(false);
  }, [txAccountId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totalBalance = useMemo(
    () => accounts.reduce((s, a) => s + Number(a.current_balance || 0), 0),
    [accounts]
  );

  const monthCashFlow = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.transaction_date.startsWith(currentMonth)) {
        if (t.type === "income") income += Number(t.amount);
        else expense += Number(t.amount);
      }
    }
    return { income, expense };
  }, [transactions, currentMonth]);

  const totalAssets = useMemo(
    () => totalBalance + assets.reduce((s, a) => s + Number(a.current_value || 0), 0),
    [totalBalance, assets]
  );
  const totalLiabilities = useMemo(
    () => liabilities.reduce((s, l) => s + Number(l.remaining_amount || 0), 0),
    [liabilities]
  );

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("accounts")
      .insert({
        name: accName.trim(),
        type: accType,
        current_balance: Number(accBalance) || 0,
      })
      .select()
      .single();

    if (!error && data) {
      setAccName("");
      setAccBalance("");
      setTxAccountId(data.id);
      loadAll();
    }
  };

  const handleDeleteAccount = async (id: string) => {
    const supabase = createClient();
    await supabase.from("accounts").delete().eq("id", id);
    loadAll();
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txAmount);
    if (!txAccountId || !amount || amount <= 0) return;

    const supabase = createClient();
    const targetAcc = accounts.find((a) => a.id === txAccountId);
    if (!targetAcc) return;

    const { error } = await supabase.from("transactions").insert({
      account_id: txAccountId,
      type: txType,
      amount,
      description: txDesc.trim(),
      transaction_date: txDate,
    });

    if (!error) {
      const delta = txType === "income" ? amount : -amount;
      await supabase
        .from("accounts")
        .update({ current_balance: Number(targetAcc.current_balance) + delta })
        .eq("id", txAccountId);

      setTxAmount("");
      setTxDesc("");
      loadAll();
    }
  };

  const handleDeleteTransaction = async (tx: Transaction) => {
    const supabase = createClient();
    const targetAcc = accounts.find((a) => a.id === tx.account_id);
    await supabase.from("transactions").delete().eq("id", tx.id);
    if (targetAcc) {
      const reverseDelta = tx.type === "income" ? -Number(tx.amount) : Number(tx.amount);
      await supabase
        .from("accounts")
        .update({ current_balance: Number(targetAcc.current_balance) + reverseDelta })
        .eq("id", targetAcc.id);
    }
    loadAll();
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    const supabase = createClient();
    await supabase.from("assets").insert({
      name: assetName.trim(),
      current_value: Number(assetValue) || 0,
    });
    setAssetName("");
    setAssetValue("");
    loadAll();
  };

  const handleAddLiability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liabilityName.trim()) return;
    const supabase = createClient();
    await supabase.from("liabilities").insert({
      name: liabilityName.trim(),
      remaining_amount: Number(liabilityAmount) || 0,
    });
    setLiabilityName("");
    setLiabilityAmount("");
    loadAll();
  };

  return (
    <div>
      <ModuleHeader
        title="Keuangan Keluarga"
        subtitle="Rekening, arus kas, dan kekayaan bersih"
      />

      <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
        {/* Hero Wallet Card */}
        <section className="card-hero p-5">
          <div className="rounded-2xl bg-[#1456D8] text-white p-5 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/10"
            />
            <p className="text-xs font-medium text-blue-100">Total Saldo Rekening</p>
            <p className="text-3xl font-bold font-mono mt-1">
              {loading ? "..." : formatRupiah(totalBalance)}
            </p>
            <p className="text-[11px] text-blue-100 mt-3">
              {accounts.length} Rekening Terhubung
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Masuk ({formatMonthId(currentMonth)})</p>
                <p className="text-xs font-bold font-mono text-slate-900 truncate">
                  {formatRupiah(monthCashFlow.income)}
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Keluar ({formatMonthId(currentMonth)})</p>
                <p className="text-xs font-bold font-mono text-slate-900 truncate">
                  {formatRupiah(monthCashFlow.expense)}
                </p>
              </div>
            </div>
          </div>
        </section>

        <SegmentedTabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* TAB: TRANSAKSI */}
      {activeTab === "transaksi" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddTransaction}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900">Catat Transaksi</h2>

            {accounts.length === 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                Buat rekening terlebih dahulu di tab Rekening sebelum mencatat transaksi.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {(["expense", "income"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTxType(t)}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                        txType === t
                          ? "bg-blue-50 border-blue-700 text-blue-800"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      {t === "expense" ? "Pengeluaran" : "Pemasukan"}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Rekening
                    </label>
                    <select
                      value={txAccountId}
                      onChange={(e) => setTxAccountId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({formatRupiah(a.current_balance)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nominal (Rp)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      placeholder="50000"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Catatan
                    </label>
                    <input
                      type="text"
                      value={txDesc}
                      onChange={(e) => setTxDesc(e.target.value)}
                      placeholder="Belanja harian, gaji, dll."
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan Transaksi</span>
                </button>
              </>
            )}
          </form>

          <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
            <div className="px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Riwayat Transaksi</h2>
            </div>
            {transactions.length === 0 ? (
              <p className="p-5 text-xs text-slate-600">Belum ada transaksi.</p>
            ) : (
              transactions.map((tx) => {
                const acc = accounts.find((a) => a.id === tx.account_id);
                return (
                  <div
                    key={tx.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {tx.description || (tx.type === "income" ? "Pemasukan" : "Pengeluaran")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateId(tx.transaction_date)} • {acc?.name ?? "Rekening"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold font-mono ${
                          tx.type === "income" ? "text-emerald-700" : "text-slate-900"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatRupiah(tx.amount)}
                      </span>
                      <button
                        type="button"
                        aria-label="Hapus transaksi"
                        onClick={() => handleDeleteTransaction(tx)}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* TAB: REKENING */}
      {activeTab === "rekening" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddAccount}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-blue-700" />
              Tambah Rekening
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                placeholder="Nama rekening (BCA, GoPay)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={accType}
                onChange={(e) => setAccType(e.target.value as AccountType)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="bank">Bank</option>
                <option value="ewallet">E-Wallet</option>
                <option value="cash">Tunai</option>
                <option value="investment">Investasi</option>
              </select>
              <input
                type="number"
                value={accBalance}
                onChange={(e) => setAccBalance(e.target.value)}
                placeholder="Saldo awal (Rp)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Rekening
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] uppercase font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                    {acc.type}
                  </span>
                  <p className="text-sm font-semibold text-slate-900 mt-1.5">{acc.name}</p>
                  <p className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    {formatRupiah(acc.current_balance)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Hapus rekening"
                  onClick={() => handleDeleteAccount(acc.id)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: NET WORTH */}
      {activeTab === "networth" && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Kekayaan Bersih</p>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {formatRupiah(totalAssets - totalLiabilities)}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Aset {formatRupiah(totalAssets)} • Liabilitas {formatRupiah(totalLiabilities)}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-700" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <form
              onSubmit={handleAddAsset}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">Aset Non-Kas</h3>
              <input
                type="text"
                required
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="Emas, Properti, dll."
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                required
                value={assetValue}
                onChange={(e) => setAssetValue(e.target.value)}
                placeholder="Nilai (Rp)"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Tambah Aset
              </button>
              <div className="space-y-2 pt-2">
                {assets.map((a) => (
                  <div key={a.id} className="flex justify-between text-xs text-slate-700">
                    <span>{a.name}</span>
                    <span className="font-mono font-semibold">{formatRupiah(a.current_value)}</span>
                  </div>
                ))}
              </div>
            </form>

            <form
              onSubmit={handleAddLiability}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">Liabilitas / Hutang</h3>
              <input
                type="text"
                required
                value={liabilityName}
                onChange={(e) => setLiabilityName(e.target.value)}
                placeholder="Cicilan, KPR, dll."
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                required
                value={liabilityAmount}
                onChange={(e) => setLiabilityAmount(e.target.value)}
                placeholder="Sisa (Rp)"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Tambah Liabilitas
              </button>
              <div className="space-y-2 pt-2">
                {liabilities.map((l) => (
                  <div key={l.id} className="flex justify-between text-xs text-slate-700">
                    <span>{l.name}</span>
                    <span className="font-mono font-semibold text-red-700">
                      {formatRupiah(l.remaining_amount)}
                    </span>
                  </div>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export default function FinancePage() {
  return <AuthGate>{() => <FinanceContent />}</AuthGate>;
}
