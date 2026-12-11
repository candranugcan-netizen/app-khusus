"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, HeartHandshake, Settings } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ModuleHeader from "@/components/ModuleHeader";
import SegmentedTabs from "@/components/SegmentedTabs";
import { createClient } from "@/lib/supabase/client";
import {
  calculatePurifikasi,
  formatDateId,
  formatMonthId,
  formatRupiah,
  getTodayIsoDate,
} from "@/lib/format";
import type { AttendanceLog, PurifikasiSettings } from "@/types/database";

type PurifikasiTab = "riwayat" | "rekap" | "pengaturan";

const TABS: { id: PurifikasiTab; label: string }[] = [
  { id: "riwayat", label: "Riwayat" },
  { id: "rekap", label: "Rekap Bulanan" },
  { id: "pengaturan", label: "Pengaturan" },
];

const DEFAULT_SETTINGS: Omit<PurifikasiSettings, "user_id" | "updated_at"> = {
  jam_masuk_std: "08:00",
  jam_pulang_std: "17:00",
  gaji_pokok: 5000000,
  hari_kerja: 22,
};

function PurifikasiContent({ userId }: { userId: string }) {
  const [activeTab, setActiveTab] = useState<PurifikasiTab>("riwayat");
  const [nowStr, setNowStr] = useState("--:--:--");
  const [dateStr, setDateStr] = useState("");
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [confirmSedekah, setConfirmSedekah] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const ss = String(now.getSeconds()).padStart(2, "0");
      setNowStr(`${hh}:${mm}:${ss}`);
      setDateStr(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [logsRes, setRes] = await Promise.all([
      supabase
        .from("attendance_logs")
        .select("*")
        .order("tanggal", { ascending: false })
        .limit(60),
      supabase
        .from("purifikasi_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    setLogs((logsRes.data as AttendanceLog[]) ?? []);
    if (setRes.data) {
      setSettings({
        jam_masuk_std: setRes.data.jam_masuk_std,
        jam_pulang_std: setRes.data.jam_pulang_std,
        gaji_pokok: Number(setRes.data.gaji_pokok),
        hari_kerja: Number(setRes.data.hari_kerja),
      });
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const todayDate = getTodayIsoDate();
  const todayLog = useMemo(
    () => logs.find((l) => l.tanggal === todayDate) ?? null,
    [logs, todayDate]
  );

  const pendingDebt = useMemo(
    () =>
      logs
        .filter((l) => l.status_sedekah === "Belum")
        .reduce((s, l) => s + Number(l.nominal_purifikasi || 0), 0),
    [logs]
  );

  const monthlyRecap = useMemo(() => {
    const map = new Map<
      string,
      { bulan: string; menit: number; total: number; disedekahkan: number }
    >();
    for (const l of logs) {
      const bulan = l.tanggal.slice(0, 7);
      const curr = map.get(bulan) ?? { bulan, menit: 0, total: 0, disedekahkan: 0 };
      curr.menit += Number(l.menit_hilang || 0);
      curr.total += Number(l.nominal_purifikasi || 0);
      if (l.status_sedekah === "Sudah") {
        curr.disedekahkan += Number(l.nominal_purifikasi || 0);
      }
      map.set(bulan, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.bulan.localeCompare(a.bulan));
  }, [logs]);

  const currentHm = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(
      2,
      "0"
    )}`;
  };

  const handleAbsenMasuk = async () => {
    setBusy(true);
    setNotice(null);
    const supabase = createClient();
    const jamMasuk = currentHm();
    const { error } = await supabase.from("attendance_logs").insert({
      tanggal: todayDate,
      jam_masuk: jamMasuk,
      status_sedekah: "Belum",
    });
    if (!error) {
      setNotice(`Absen masuk tercatat pada ${jamMasuk}.`);
      await loadData();
    }
    setBusy(false);
  };

  const handleAbsenPulang = async () => {
    if (!todayLog) return;
    setBusy(true);
    setNotice(null);
    const jamPulang = currentHm();
    const hasil = calculatePurifikasi(
      todayLog.jam_masuk,
      jamPulang,
      settings.jam_masuk_std,
      settings.jam_pulang_std,
      settings.gaji_pokok,
      settings.hari_kerja
    );

    const supabase = createClient();
    const { error } = await supabase
      .from("attendance_logs")
      .update({
        jam_pulang: jamPulang,
        menit_hilang: hasil.menit,
        nominal_purifikasi: hasil.nominal,
        status_sedekah: hasil.nominal === 0 ? "Sudah" : "Belum",
      })
      .eq("id", todayLog.id);

    if (!error) {
      setNotice(
        hasil.menit === 0
          ? `Absen pulang ${jamPulang}. Jam kerja penuh, tidak ada nominal purifikasi.`
          : `Absen pulang ${jamPulang}. Terpotong ${hasil.menit} menit (${formatRupiah(
              hasil.nominal
            )}).`
      );
      await loadData();
    }
    setBusy(false);
  };

  const handleMarkSedekah = async () => {
    setBusy(true);
    const supabase = createClient();
    await supabase
      .from("attendance_logs")
      .update({ status_sedekah: "Sudah", sedekah_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("status_sedekah", "Belum");
    setConfirmSedekah(false);
    setNotice("Seluruh nominal tertunda ditandai sudah disedekahkan.");
    await loadData();
    setBusy(false);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const supabase = createClient();
    await supabase.from("purifikasi_settings").upsert({
      user_id: userId,
      jam_masuk_std: settings.jam_masuk_std,
      jam_pulang_std: settings.jam_pulang_std,
      gaji_pokok: Number(settings.gaji_pokok),
      hari_kerja: Number(settings.hari_kerja),
      updated_at: new Date().toISOString(),
    });
    setNotice("Pengaturan jam kerja & gaji berhasil disimpan.");
    setBusy(false);
  };

  return (
    <div>
      <ModuleHeader
        title="Absensi & Purifikasi"
        subtitle="Catat jam kerja dan bersihkan nominal waktu terpotong"
      />

      <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
        {notice && (
          <div className="rounded-xl bg-white border border-blue-200 px-4 py-3 text-xs font-medium text-blue-900 shadow-xs">
            {notice}
          </div>
        )}

        {/* Hero Overlapping Card: Today's Attendance + Pending Purification */}
        <section className="card-hero p-5 space-y-5">
          <div className="rounded-2xl bg-[#1456D8] text-white p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-blue-100">Harta Belum Dibersihkan</p>
              <p className="text-2xl font-bold font-mono mt-0.5">{formatRupiah(pendingDebt)}</p>
            </div>
            <HeartHandshake className="w-7 h-7 text-blue-200 shrink-0" />
          </div>

          {pendingDebt > 0 && !confirmSedekah && (
            <button
              type="button"
              onClick={() => setConfirmSedekah(true)}
              className="w-full min-h-[44px] rounded-xl bg-blue-50 text-[#1456D8] hover:bg-blue-100 text-xs font-semibold transition-colors"
            >
              Tandai Sudah Disedekahkan
            </button>
          )}

          {confirmSedekah && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-800">
                Konfirmasi sudah disedekahkan?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSedekah(false)}
                  className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkSedekah}
                  className="min-h-[36px] px-3 rounded-lg bg-[#1456D8] text-xs font-semibold text-white"
                >
                  Ya, Sudah
                </button>
              </div>
            </div>
          )}

          <div className="text-center pt-1 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Absensi Hari Ini
            </p>
            <p className="text-3xl font-bold font-mono text-slate-900 mt-1 tracking-wider">
              {nowStr}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{dateStr}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 text-center">
              <p className="text-xs text-slate-500">Jam Masuk</p>
              <p className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {todayLog?.jam_masuk ?? "--:--"}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3 text-center">
              <p className="text-xs text-slate-500">Jam Pulang</p>
              <p className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {todayLog?.jam_pulang ?? "--:--"}
              </p>
            </div>
          </div>

          {!todayLog ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleAbsenMasuk}
              className="w-full min-h-[48px] rounded-xl bg-[#1456D8] hover:bg-[#0F46B5] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Clock className="w-4 h-4" />
              <span>Absen Masuk</span>
            </button>
          ) : !todayLog.jam_pulang ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleAbsenPulang}
              className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Clock className="w-4 h-4" />
              <span>Absen Pulang & Hitung Harta</span>
            </button>
          ) : (
            <div className="min-h-[48px] rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-2 w-full">
              <CheckCircle2 className="w-4 h-4" />
              <span>Absensi Hari Ini Selesai</span>
            </div>
          )}
        </section>

        <SegmentedTabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* TAB: RIWAYAT */}
      {activeTab === "riwayat" && (
        <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
          {logs.length === 0 ? (
            <p className="p-5 text-xs text-slate-600">Belum ada riwayat absensi.</p>
          ) : (
            logs.slice(0, 15).map((log) => (
              <div key={log.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateId(log.tanggal)}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    {log.jam_masuk} - {log.jam_pulang ?? "--:--"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {formatRupiah(log.nominal_purifikasi)}
                  </p>
                  <span
                    className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md mt-1 ${
                      log.status_sedekah === "Sudah"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {log.menit_hilang} mnt • {log.status_sedekah}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB: REKAP BULANAN */}
      {activeTab === "rekap" && (
        <div className="space-y-3">
          {monthlyRecap.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-xs text-slate-600">
              Belum ada rekap bulanan.
            </div>
          ) : (
            monthlyRecap.map((r) => (
              <div
                key={r.bulan}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2"
              >
                <p className="text-sm font-bold text-blue-800 border-b border-slate-100 pb-2">
                  {formatMonthId(r.bulan)}
                </p>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Waktu Terpotong</span>
                  <span className="font-mono font-semibold text-slate-900">{r.menit} Menit</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Total Nominal Purifikasi</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatRupiah(r.total)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Telah Disedekahkan</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {formatRupiah(r.disedekahkan)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: PENGATURAN */}
      {activeTab === "pengaturan" && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-700" />
            Standar Jam Kerja & Gaji
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jam Masuk Standar
              </label>
              <input
                type="time"
                value={settings.jam_masuk_std}
                onChange={(e) => setSettings({ ...settings, jam_masuk_std: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jam Pulang Standar
              </label>
              <input
                type="time"
                value={settings.jam_pulang_std}
                onChange={(e) => setSettings({ ...settings, jam_pulang_std: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Gaji Pokok (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={settings.gaji_pokok}
                onChange={(e) =>
                  setSettings({ ...settings, gaji_pokok: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Hari Kerja / Bulan
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={settings.hari_kerja}
                onChange={(e) =>
                  setSettings({ ...settings, hari_kerja: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            Simpan Pengaturan
          </button>
        </form>
      )}
      </div>
    </div>
  );
}

export default function PurifikasiPage() {
  return <AuthGate>{(user) => <PurifikasiContent userId={user.id} />}</AuthGate>;
}
