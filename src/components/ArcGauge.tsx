"use client";

export default function ArcGauge({
  percent,
  label,
  valueText,
  subText,
  color = "#1456D8",
}: {
  percent: number;
  label: string;
  valueText: string;
  subText?: string;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 68;
  const cx = 90;
  const cy = 86;
  // 240-degree arc from 150deg to 390deg
  const startAngle = 150;
  const sweepAngle = 240;
  const endAngle = startAngle + (sweepAngle * clamped) / 100;

  const polarToCartesian = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (start: number, end: number) => {
    const s = polarToCartesian(start);
    const e = polarToCartesian(end);
    const largeArc = end - start <= 180 ? "0" : "1";
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  };

  const trackPath = describeArc(startAngle, startAngle + sweepAngle);
  const valuePath = clamped > 0 ? describeArc(startAngle, endAngle) : "";

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[180px] h-[148px] flex items-center justify-center">
        <svg viewBox="0 0 180 150" className="w-full h-full">
          <path
            d={trackPath}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {valuePath && (
            <path
              d={valuePath}
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 text-center px-4">
          <span className="text-[11px] font-medium text-slate-500">{label}</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-0.5 leading-tight">
            {valueText}
          </span>
          {subText && (
            <span className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[130px]">
              {subText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
