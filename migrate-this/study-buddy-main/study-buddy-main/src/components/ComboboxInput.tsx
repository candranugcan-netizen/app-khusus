'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ComboboxInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
}

export default function ComboboxInput({ label, value, onChange, options, placeholder }: ComboboxInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filtered, setFiltered] = useState(options);

  useEffect(() => {
    if (!value) {
      setFiltered(options);
    } else {
      setFiltered(
        options.filter((opt) =>
          opt.toLowerCase().includes(value.toLowerCase())
        )
      );
    }
  }, [value, options]);

  return (
    <div className="relative">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none pr-10"
        />
        <ChevronDown size={16} className="absolute right-3 top-2.5 text-slate-400 pointer-events-none" />
      </div>
      
      {isOpen && filtered.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1">
          {filtered.map((opt) => (
            <li
              key={opt}
              onClick={() => {
                onChange(opt);
                setIsOpen(false);
              }}
              className="px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/50 cursor-pointer transition-colors"
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}