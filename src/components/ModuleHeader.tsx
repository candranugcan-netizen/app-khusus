"use client";

import Link from "next/link";
import { User as UserIcon } from "lucide-react";

export default function ModuleHeader({
  title,
  subtitle,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <header className="relative bg-[#1456D8] text-white pt-6 pb-20 px-5 sm:px-6 md:rounded-b-3xl overflow-hidden">
      {/* Subtle geometric corner accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-12 w-24 h-24 rounded-full bg-white/5"
      />

      <div className="relative flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">{title}</h1>
          {subtitle && <p className="text-xs text-blue-100 mt-0.5">{subtitle}</p>}
        </div>
        {rightSlot ?? (
          <Link
            href="/profile"
            aria-label="Profil pengguna"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
          >
            <UserIcon className="w-5 h-5" />
          </Link>
        )}
      </div>
    </header>
  );
}
