'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Lock, Delete, Mail, ArrowRight, UserPlus, LogIn, KeyRound } from 'lucide-react';

export default function LoginPage() {
  // State Mode: 'pin' | 'email_setup' | 'signup' | 'convert_old'
  const [mode, setMode] = useState<'pin' | 'email_setup' | 'signup' | 'convert_old'>('pin');

  const [email, setEmail] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const router = useRouter();

  // Load email dari localStorage saat pertama kali halaman dibuka
  useEffect(() => {
    const savedEmail = localStorage.getItem('study_buddy_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setMode('pin');
    } else {
      setMode('email_setup');
    }
  }, []);

  // Handler Input Keypad PIN
  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      const newPin = pin + num;
      setPin(newPin);
      setMessage(null);

      // Otomatis verifikasi jika PIN sudah 6 digit
      if (newPin.length === 6) {
        if (mode === 'pin') {
          handlePinLogin(newPin);
        } else if (mode === 'signup') {
          handleSignUp(newPin);
        } else if (mode === 'convert_old') {
          handleConvertOldPassword(newPin);
        }
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setMessage(null);
  };

  // 1. PROSES LOGIN DENGAN PIN
  const handlePinLogin = async (inputPin: string) => {
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: inputPin,
    });

    if (error) {
      setMessage({ type: 'error', text: 'PIN yang Anda masukkan salah.' });
      setPin('');
      setLoading(false);
    } else {
      localStorage.setItem('study_buddy_email', email);
      router.push('/');
      router.refresh();
    }
  };

  // 2. PROSES DAFTAR AKUN BARU DENGAN PIN
  const handleSignUp = async (inputPin: string) => {
    if (!email.trim()) {
      setMessage({ type: 'error', text: 'Masukkan email terlebih dahulu.' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.signUp({
      email,
      password: inputPin,
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
      setPin('');
      setLoading(false);
    } else {
      localStorage.setItem('study_buddy_email', email);
      setMessage({ type: 'success', text: 'Akun berhasil dibuat! Mengalihkan...' });
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 1000);
    }
  };

  // 3. PROSES MENGUBAH PASSWORD LAMA KE PIN 6 DIGIT
  const handleConvertOldPassword = async (newPin: string) => {
    setLoading(true);
    setMessage(null);

    // Login dulu dengan password lama
    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email,
      password: oldPassword,
    });

    if (loginErr) {
      setMessage({ type: 'error', text: 'Password lama Anda salah.' });
      setPin('');
      setLoading(false);
      return;
    }

    // Ubah password ke PIN baru
    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPin,
    });

    if (updateErr) {
      setMessage({ type: 'error', text: updateErr.message });
      setPin('');
      setLoading(false);
    } else {
      localStorage.setItem('study_buddy_email', email);
      setMessage({ type: 'success', text: 'PIN berhasil diaktifkan! Mengalihkan...' });
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 1000);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100 p-4 transition-colors">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl flex flex-col items-center space-y-6">
        
        {/* Header Icon */}
        <div className="flex flex-col items-center space-y-2 text-center">
          <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <Lock size={28} />
          </div>
          <h1 className="text-lg font-bold text-slate-100 tracking-wide">
            {mode === 'pin' && 'Masukkan PIN Key'}
            {mode === 'email_setup' && 'Masukkan Email Anda'}
            {mode === 'signup' && 'Buat PIN 6 Digit'}
            {mode === 'convert_old' && 'Ganti Password ke PIN'}
          </h1>
          {email && mode !== 'email_setup' && (
            <p className="text-xs text-slate-400 bg-slate-800/60 px-3 py-1 rounded-full border border-slate-700/50">
              {email}
            </p>
          )}
        </div>

        {/* Pesan Notifikasi */}
        {message && (
          <div
            className={`w-full text-xs text-center p-3 rounded-xl border ${
              message.type === 'error'
                ? 'bg-rose-950/50 text-rose-300 border-rose-800/50'
                : 'bg-emerald-950/50 text-emerald-300 border-emerald-800/50'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* FORM INPUT EMAIL (Jika belum ada email tersimpan di HP/Browser) */}
        {mode === 'email_setup' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) {
                localStorage.setItem('study_buddy_email', email);
                setMode('pin');
              }
            }}
            className="w-full space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Akun</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 text-slate-500" size={18} />
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition"
            >
              <span>Lanjut Masukkan PIN</span>
              <ArrowRight size={16} />
            </button>

            <div className="pt-2 text-center border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setMode('signup');
                }}
                className="text-xs text-blue-400 hover:underline"
              >
                Belum punya akun? Daftar gratis
              </button>
            </div>
          </form>
        )}

        {/* FORM KONVERSI PASSWORD LAMA (Khusus Akunmu yang Password-nya Masih >6 Digit) */}
        {mode === 'convert_old' && (
          <div className="w-full space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Password Lama Anda</label>
              <input
                type="password"
                required
                placeholder="Masukkan password lama..."
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Setelah mengisi password lama, ketik **6 Digit PIN Baru** Anda di bawah ini:
            </p>
          </div>
        )}

        {/* INDIKATOR BULATAN PIN 6 DIGIT & KEYPAD */}
        {mode !== 'email_setup' && (
          <>
            {/* Indikator Dots */}
            <div className="flex justify-center gap-3 py-2">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className={`h-3.5 w-3.5 rounded-full border-2 transition-all duration-200 ${
                    i < pin.length
                      ? 'bg-blue-500 border-blue-500 scale-110 shadow-md shadow-blue-500/50'
                      : 'border-slate-700 bg-transparent'
                  }`}
                />
              ))}
            </div>

            {loading && <p className="text-xs text-blue-400 font-medium">Memproses PIN...</p>}

            {/* KEYPAD NUMERIK E-BANKING */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-[260px] pt-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  disabled={loading || pin.length >= 6}
                  className="h-14 w-14 rounded-full bg-slate-800/80 text-lg font-semibold text-slate-100 hover:bg-slate-700 active:bg-blue-600 transition flex items-center justify-center mx-auto border border-slate-700/50 shadow-sm"
                >
                  {num}
                </button>
              ))}

              <div className="h-14 w-14" />

              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                disabled={loading || pin.length >= 6}
                className="h-14 w-14 rounded-full bg-slate-800/80 text-lg font-semibold text-slate-100 hover:bg-slate-700 active:bg-blue-600 transition flex items-center justify-center mx-auto border border-slate-700/50 shadow-sm"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={loading || pin.length === 0}
                className="h-14 w-14 rounded-full bg-transparent text-slate-400 hover:text-slate-100 transition flex items-center justify-center mx-auto"
              >
                <Delete size={20} />
              </button>
            </div>

            {/* NAVIGASI TAMBAHAN / ACTION BOTTOM */}
            {/* <div className="w-full border-t border-slate-800/80 pt-4 flex flex-col items-center gap-2 text-xs">
              {mode === 'pin' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPin('');
                      setMode('convert_old');
                    }}
                    className="text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <KeyRound size={13} />
                    <span>Password lama kamu &gt;6 digit? Ubah ke PIN</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPin('');
                      setMode('email_setup');
                    }}
                    className="text-slate-400 hover:text-slate-200 transition"
                  >
                    Ganti Akun / Email Lain
                  </button>
                </>
              )}

              {mode === 'signup' && (
                <button
                  type="button"
                  onClick={() => {
                    setPin('');
                    setMode('email_setup');
                  }}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Sudah punya akun? Masuk di sini
                </button>
              )}

              {mode === 'convert_old' && (
                <button
                  type="button"
                  onClick={() => {
                    setPin('');
                    setMode('pin');
                  }}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Batal, kembali ke Login PIN
                </button>
              )}
            </div> */}
          </>
        )}

      </div>
    </div>
  );
}