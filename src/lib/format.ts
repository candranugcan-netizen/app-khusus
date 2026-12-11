import type { OilStatusResult, Vehicle } from "@/types/database";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayIsoDate().slice(0, 7);
}

export function formatDateId(raw?: string | null): string {
  if (!raw || raw === "-") return "-";
  const datePart = raw.split("T")[0];
  const parts = datePart.split("-");
  if (parts.length !== 3) return raw;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agt",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const monthIdx = Number.parseInt(parts[1], 10) - 1;
  return `${parts[2]} ${months[monthIdx] ?? parts[1]} ${parts[0]}`;
}

export function formatMonthId(yyyyMm: string): string {
  const parts = yyyyMm.split("-");
  if (parts.length < 2) return yyyyMm;
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const idx = Number.parseInt(parts[1], 10) - 1;
  return `${months[idx] ?? parts[1]} ${parts[0]}`;
}

export function calculatePurifikasi(
  masukAktual: string,
  pulangAktual: string,
  stdMasuk: string,
  stdPulang: string,
  gajiPokok: number,
  hariKerja: number
): { menit: number; nominal: number } {
  const toMins = (t: string) => {
    const [h, m] = t.replace(".", ":").split(":");
    return (Number.parseInt(h || "0", 10) * 60) + Number.parseInt(m || "0", 10);
  };

  const sMasuk = toMins(stdMasuk);
  const sPulang = toMins(stdPulang);
  const aMasuk = toMins(masukAktual);
  const aPulang = toMins(pulangAktual);

  const workMinsPerDay = Math.max(1, sPulang - sMasuk);
  const totalMinsMonth = Math.max(1, hariKerja) * workMinsPerDay;
  const gajiPerMenit = Math.max(0, gajiPokok) / totalMinsMonth;

  const telat = Math.max(0, aMasuk - sMasuk);
  const pulangCepat = Math.max(0, sPulang - aPulang);
  const menit = telat + pulangCepat;

  return {
    menit,
    nominal: Math.round(menit * gajiPerMenit),
  };
}

const MAX_OIL_KM = 2000;
const MAX_OIL_DAYS = 60;

export function evaluateOilStatus(vehicle: Vehicle): OilStatusResult {
  const currentOdo = Number(vehicle.odometer_saat_ini) || 0;
  const lastOilOdo = Number(vehicle.km_ganti_oli_terakhir) || 0;
  const kmDiff = Math.max(0, currentOdo - lastOilOdo);
  const kmRemaining = MAX_OIL_KM - kmDiff;

  const lastDate = vehicle.tgl_ganti_oli_terakhir
    ? new Date(vehicle.tgl_ganti_oli_terakhir)
    : new Date();
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - lastDate.getTime());
  const daysDiff = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const daysRemaining = MAX_OIL_DAYS - daysDiff;

  if (kmDiff >= MAX_OIL_KM || daysDiff >= MAX_OIL_DAYS) {
    let reason = "Melewati batas ";
    if (kmDiff >= MAX_OIL_KM && daysDiff >= MAX_OIL_DAYS) {
      reason += "jarak (2.000 KM) dan waktu (60 hari).";
    } else if (kmDiff >= MAX_OIL_KM) {
      reason += "jarak tempuh (2.000 KM).";
    } else {
      reason += "waktu (60 hari).";
    }
    return { status: "DANGER", kmDiff, daysDiff, kmRemaining, daysRemaining, reason };
  }

  if (kmDiff >= MAX_OIL_KM * 0.8 || daysDiff >= MAX_OIL_DAYS * 0.8) {
    return {
      status: "WARNING",
      kmDiff,
      daysDiff,
      kmRemaining,
      daysRemaining,
      reason: "Mendekati jadwal ganti oli.",
    };
  }

  return {
    status: "SAFE",
    kmDiff,
    daysDiff,
    kmRemaining,
    daysRemaining,
    reason: "Kondisi oli mesin masih prima.",
  };
}
