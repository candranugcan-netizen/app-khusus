export type AccountType = "bank" | "ewallet" | "cash" | "investment";
export type TransactionType = "income" | "expense";

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  current_balance: number;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  transaction_date: string;
  created_at: string;
}

export interface Asset {
  id: string;
  user_id: string;
  name: string;
  category: string;
  current_value: number;
  created_at: string;
}

export interface Liability {
  id: string;
  user_id: string;
  name: string;
  remaining_amount: number;
  created_at: string;
}

export interface PurifikasiSettings {
  user_id: string;
  jam_masuk_std: string;
  jam_pulang_std: string;
  gaji_pokok: number;
  hari_kerja: number;
  updated_at: string;
}

export interface AttendanceLog {
  id: string;
  user_id: string;
  tanggal: string;
  jam_masuk: string;
  jam_pulang: string | null;
  menit_hilang: number;
  nominal_purifikasi: number;
  status_sedekah: "Belum" | "Sudah";
  sedekah_at: string | null;
  created_at: string;
}

export interface Vehicle {
  id: string;
  user_id: string;
  nama_kendaraan: string;
  plat_nomor: string;
  odometer_saat_ini: number;
  tgl_ganti_oli_terakhir: string;
  km_ganti_oli_terakhir: number;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceLog {
  id: string;
  user_id: string;
  vehicle_id: string;
  tanggal: string;
  jenis_servis: string;
  odometer: number;
  biaya: number;
  catatan: string;
  created_at: string;
}

export interface FuelLog {
  id: string;
  user_id: string;
  vehicle_id: string;
  tanggal: string;
  odometer: number;
  liter: number;
  total_biaya: number;
  created_at: string;
}

export interface OilStatusResult {
  status: "SAFE" | "WARNING" | "DANGER";
  kmDiff: number;
  daysDiff: number;
  kmRemaining: number;
  daysRemaining: number;
  reason: string;
}

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  status: "Ingin Baca" | "Sedang Baca" | "Selesai";
  current_page: number;
  total_pages: number;
  notes: string;
  created_at: string;
}

export interface Kajian {
  id: string;
  user_id: string;
  title: string;
  ustadz: string;
  tanggal: string;
  lokasi: string;
  summary: string;
  created_at: string;
}

export interface Quote {
  id: string;
  user_id: string;
  quote_text: string;
  source: string;
  category: string;
  created_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  note_type: "todo" | "idea";
  is_done: boolean;
  priority: "low" | "medium" | "high";
  category: string;
  due_date: string | null;
  created_at: string;
}
