"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const router = useRouter();

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/");
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage({
          type: "success",
          text: "Akun berhasil dibuat. Silakan cek email untuk verifikasi atau langsung masuk.",
        });
        setMode("login");
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Terjadi kesalahan autentikasi.";
      setMessage({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-10">
      <div className="mx-auto w-full max-w-sm pt-6">
        <div className="flex items-center gap-2.5 mb-8">
          <Image
            src="/logo.png"
            alt="Logo App Khusus"
            width={40}
            height={40}
            className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200/80 p-1"
          />
          <span className="text-sm font-bold text-slate-900">App Khusus</span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {mode === "login" ? "Selamat Datang" : "Buat Akun Baru"}
        </h1>
        <p className="text-xs text-slate-500 mt-1.5 mb-8">
          Masuk untuk mengakses Keuangan, Absensi, Kendaraan, dan Belajar.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Email
            </label>
            <div className="relative">
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[46px] pr-9 border-b border-slate-300 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1456D8] focus:outline-none transition-colors"
              />
              {isEmailValid && (
                <span className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full min-h-[46px] border-b border-slate-300 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1456D8] focus:outline-none transition-colors"
            />
          </div>

          {message && (
            <div
              role="alert"
              className={`rounded-xl px-4 py-3 text-xs font-medium border ${
                message.type === "error"
                  ? "bg-red-50 text-red-800 border-red-200"
                  : "bg-blue-50 text-blue-900 border-blue-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-[#1456D8] hover:bg-[#0F46B5] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 mt-2"
          >
            {loading ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar"}
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-slate-500 pt-8">
        {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setMessage(null);
          }}
          className="font-semibold text-[#1456D8] hover:underline py-2 px-1"
        >
          {mode === "login" ? "Daftar" : "Masuk"}
        </button>
      </p>
    </div>
  );
}
