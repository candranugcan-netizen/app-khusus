"use client";

export interface TabOption<T extends string> {
  id: T;
  label: string;
}

export default function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex p-1 rounded-xl bg-white border border-slate-200/80 gap-1 overflow-x-auto no-scrollbar"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`flex-1 min-w-fit px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isActive
                ? "bg-[#1456D8] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
