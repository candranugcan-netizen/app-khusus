'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface CustomFilterSelectProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
}

export default function CustomFilterSelect({ label, value, onChange, options }: CustomFilterSelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
      >
        <span className="truncate">{value}</span>
        <ChevronDown size={14} className="text-slate-400 flex-shrink-0" />
      </button>
      {isOpen && (
        <ul className="absolute z-50 w-full mt-1 max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1">
          {options.map((opt) => (
            <li
              key={opt}
              onClick={() => onChange(opt)}
              className={`px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                value === opt
                  ? 'bg-blue-50 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}