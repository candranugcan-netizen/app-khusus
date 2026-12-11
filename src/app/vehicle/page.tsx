"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Car, CheckCircle2, Fuel, Gauge, Plus, Trash2, Wrench } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import ArcGauge from "@/components/ArcGauge";
import ModuleHeader from "@/components/ModuleHeader";
import SegmentedTabs from "@/components/SegmentedTabs";
import { createClient } from "@/lib/supabase/client";
import { evaluateOilStatus, formatDateId, formatRupiah, getTodayIsoDate } from "@/lib/format";
import type { FuelLog, MaintenanceLog, Vehicle } from "@/types/database";

type VehicleTab = "servis" | "bbm" | "kelola";

const TABS: { id: VehicleTab; label: string }[] = [
  { id: "servis", label: "Servis & Oli" },
  { id: "bbm", label: "Log BBM" },
  { id: "kelola", label: "Kendaraan" },
];

function VehicleContent() {
  const [activeTab, setActiveTab] = useState<VehicleTab>("servis");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);

  // Forms
  const [vName, setVName] = useState("");
  const [vPlate, setVPlate] = useState("");
  const [vOdo, setVOdo] = useState("");

  const [sDate, setSDate] = useState(getTodayIsoDate());
  const [sType, setSType] = useState("Ganti Oli Mesin");
  const [sOdo, setSOdo] = useState("");
  const [sCost, setSCost] = useState("");
  const [sNote, setSNote] = useState("");
  const [isOilChange, setIsOilChange] = useState(true);

  const [fDate, setFDate] = useState(getTodayIsoDate());
  const [fOdo, setFOdo] = useState("");
  const [fLiter, setFLiter] = useState("");
  const [fCost, setFCost] = useState("");

  const loadVehicles = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("vehicles")
      .select("*")
      .order("created_at", { ascending: true });
    const list = (data as Vehicle[]) ?? [];
    setVehicles(list);
    if (list.length > 0 && !list.some((v) => v.id === selectedId)) {
      setSelectedId(list[0].id);
    }
  }, [selectedId]);

  const loadLogs = useCallback(async (vehicleId: string) => {
    if (!vehicleId) {
      setMaintenanceLogs([]);
      setFuelLogs([]);
      return;
    }
    const supabase = createClient();
    const [mRes, fRes] = await Promise.all([
      supabase
        .from("maintenance_logs")
        .select("*")
        .eq("vehicle_id", vehicleId)
        .order("tanggal", { ascending: false })
        .limit(20),
      supabase
        .from("fuel_logs")
        .select("*")
        .eq("vehicle_id", vehicleId)
        .order("tanggal", { ascending: false })
        .limit(20),
    ]);
    setMaintenanceLogs((mRes.data as MaintenanceLog[]) ?? []);
    setFuelLogs((fRes.data as FuelLog[]) ?? []);
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    loadLogs(selectedId);
  }, [selectedId, loadLogs]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedId) ?? null,
    [vehicles, selectedId]
  );

  const oilStatus = selectedVehicle ? evaluateOilStatus(selectedVehicle) : null;

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    const odo = Number(vOdo) || 0;
    const today = getTodayIsoDate();
    const supabase = createClient();
    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        nama_kendaraan: vName.trim(),
        plat_nomor: vPlate.trim() || "-",
        odometer_saat_ini: odo,
        tgl_ganti_oli_terakhir: today,
        km_ganti_oli_terakhir: odo,
      })
      .select()
      .single();

    if (!error && data) {
      setVName("");
      setVPlate("");
      setVOdo("");
      setSelectedId(data.id);
      loadVehicles();
      setActiveTab("servis");
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    const supabase = createClient();
    await supabase.from("vehicles").delete().eq("id", id);
    loadVehicles();
  };

  const handleAddMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle || !sType.trim()) return;
    const odo = Number(sOdo) || selectedVehicle.odometer_saat_ini;
    const supabase = createClient();

    const { error } = await supabase.from("maintenance_logs").insert({
      vehicle_id: selectedVehicle.id,
      tanggal: sDate,
      jenis_servis: sType.trim(),
      odometer: odo,
      biaya: Number(sCost) || 0,
      catatan: sNote.trim(),
    });

    if (!error) {
      const updates: Partial<Vehicle> = {
        odometer_saat_ini: Math.max(selectedVehicle.odometer_saat_ini, odo),
        updated_at: new Date().toISOString(),
      };
      if (isOilChange) {
        updates.tgl_ganti_oli_terakhir = sDate;
        updates.km_ganti_oli_terakhir = odo;
      }
      await supabase.from("vehicles").update(updates).eq("id", selectedVehicle.id);

      setSOdo("");
      setSCost("");
      setSNote("");
      loadVehicles();
      loadLogs(selectedVehicle.id);
    }
  };

  const handleAddFuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    const odo = Number(fOdo) || selectedVehicle.odometer_saat_ini;
    const supabase = createClient();

    const { error } = await supabase.from("fuel_logs").insert({
      vehicle_id: selectedVehicle.id,
      tanggal: fDate,
      odometer: odo,
      liter: Number(fLiter) || 0,
      total_biaya: Number(fCost) || 0,
    });

    if (!error) {
      if (odo > selectedVehicle.odometer_saat_ini) {
        await supabase
          .from("vehicles")
          .update({ odometer_saat_ini: odo, updated_at: new Date().toISOString() })
          .eq("id", selectedVehicle.id);
      }
      setFOdo("");
      setFLiter("");
      setFCost("");
      loadVehicles();
      loadLogs(selectedVehicle.id);
    }
  };

  const oilGaugePercent = oilStatus
    ? Math.min(100, Math.round((oilStatus.kmDiff / 2000) * 100))
    : 0;
  const oilGaugeColor =
    oilStatus?.status === "DANGER"
      ? "#DC2626"
      : oilStatus?.status === "WARNING"
      ? "#D97706"
      : "#1456D8";

  return (
    <div>
      <ModuleHeader
        title="Kendaraan (Motivo)"
        subtitle="Pantau odometer, pengingat ganti oli, servis, dan BBM"
      />

      <div className="px-4 sm:px-6 -mt-12 space-y-5 pb-6 relative z-10">
        {/* Hero Card: Vehicle Selector + Oil Arc Gauge */}
        <section className="card-hero p-5 space-y-4">
          {vehicles.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {vehicles.map((v) => {
                const active = v.id === selectedId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedId(v.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold shrink-0 transition-colors inline-flex items-center gap-2 ${
                      active
                        ? "bg-[#1456D8] text-white border-[#1456D8]"
                        : "bg-[#F6F8FC] text-slate-700 border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>{v.nama_kendaraan}</span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedVehicle && oilStatus ? (
            <>
              <ArcGauge
                percent={oilGaugePercent}
                color={oilGaugeColor}
                label="Pemakaian Oli"
                valueText={`${oilStatus.kmDiff.toLocaleString("id-ID")} KM`}
                subText={`dari batas 2.000 KM • ${oilStatus.status}`}
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#1456D8] font-medium">
                    <Gauge className="w-4 h-4" />
                    <span>Odometer</span>
                  </div>
                  <p className="text-sm font-bold font-mono text-slate-900 mt-1">
                    {selectedVehicle.odometer_saat_ini.toLocaleString("id-ID")} KM
                  </p>
                </div>
                <div className="rounded-xl bg-[#F6F8FC] border border-slate-200/70 p-3">
                  <p className="text-xs text-slate-600 font-medium">Oli Terakhir</p>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {formatDateId(selectedVehicle.tgl_ganti_oli_terakhir)}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 flex items-center justify-center gap-1.5">
                {oilStatus.status === "SAFE" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>{oilStatus.reason}</span>
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-600 text-center py-4">
              Belum ada kendaraan. Tambahkan kendaraan pertama kamu di tab <strong>Kendaraan</strong>.
            </p>
          )}
        </section>

        <SegmentedTabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* TAB: SERVIS */}
      {activeTab === "servis" && selectedVehicle && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddMaintenance}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-blue-700" />
              Catat Servis
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={sType}
                onChange={(e) => setSType(e.target.value)}
                placeholder="Jenis servis"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="date"
                value={sDate}
                onChange={(e) => setSDate(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                value={sOdo}
                onChange={(e) => setSOdo(e.target.value)}
                placeholder={`Odometer (saat ini ${selectedVehicle.odometer_saat_ini})`}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <input
                type="number"
                value={sCost}
                onChange={(e) => setSCost(e.target.value)}
                placeholder="Biaya (Rp)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <input
              type="text"
              value={sNote}
              onChange={(e) => setSNote(e.target.value)}
              placeholder="Catatan tambahan (opsional)"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 py-1">
              <input
                type="checkbox"
                checked={isOilChange}
                onChange={(e) => setIsOilChange(e.target.checked)}
                className="w-4 h-4 accent-blue-700"
              />
              <span>Reset pengingat ganti oli (tandai sebagai ganti oli mesin)</span>
            </label>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Catatan Servis
            </button>
          </form>

          <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
            {maintenanceLogs.length === 0 ? (
              <p className="p-5 text-xs text-slate-600">Belum ada riwayat servis.</p>
            ) : (
              maintenanceLogs.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.jenis_servis}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateId(m.tanggal)} • {Number(m.odometer).toLocaleString("id-ID")} KM
                    </p>
                    {m.catatan && <p className="text-xs text-slate-600 mt-1">{m.catatan}</p>}
                  </div>
                  <p className="text-sm font-bold font-mono text-slate-900 shrink-0">
                    {formatRupiah(m.biaya)}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB: BBM */}
      {activeTab === "bbm" && selectedVehicle && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddFuel}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Fuel className="w-4 h-4 text-blue-700" />
              Catat Pengisian BBM
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="date"
                value={fDate}
                onChange={(e) => setFDate(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                value={fOdo}
                onChange={(e) => setFOdo(e.target.value)}
                placeholder={`Odometer (${selectedVehicle.odometer_saat_ini})`}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <input
                type="number"
                step="0.01"
                required
                value={fLiter}
                onChange={(e) => setFLiter(e.target.value)}
                placeholder="Jumlah Liter (mis. 3.5)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <input
                type="number"
                required
                value={fCost}
                onChange={(e) => setFCost(e.target.value)}
                placeholder="Total Biaya (Rp)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Log BBM
            </button>
          </form>

          <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
            {fuelLogs.length === 0 ? (
              <p className="p-5 text-xs text-slate-600">Belum ada riwayat pengisian BBM.</p>
            ) : (
              fuelLogs.map((f) => (
                <div key={f.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {f.liter} Liter
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateId(f.tanggal)} • {Number(f.odometer).toLocaleString("id-ID")} KM
                    </p>
                  </div>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {formatRupiah(f.total_biaya)}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB: KELOLA KENDARAAN */}
      {activeTab === "kelola" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddVehicle}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-700" />
              Tambah Kendaraan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Nama (Honda Vario 160)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={vPlate}
                onChange={(e) => setVPlate(e.target.value)}
                placeholder="Plat Nomor"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                required
                value={vOdo}
                onChange={(e) => setVOdo(e.target.value)}
                placeholder="Odometer Awal (KM)"
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              Simpan Kendaraan
            </button>
          </form>

          <div className="space-y-2.5">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{v.nama_kendaraan}</p>
                  <p className="text-xs text-slate-500">
                    {v.plat_nomor} • {v.odometer_saat_ini.toLocaleString("id-ID")} KM
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Hapus kendaraan"
                  onClick={() => handleDeleteVehicle(v.id)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export default function VehiclePage() {
  return <AuthGate>{() => <VehicleContent />}</AuthGate>;
}
