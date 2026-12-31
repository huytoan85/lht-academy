"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import type { DateRangePreset } from "@/lib/admin/date-range";

interface DateRangeFilterProps {
  range: DateRangePreset;
  fromInput: string;
  toInput: string;
}

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: "today", label: "Hôm nay" },
  { id: "7d", label: "7 ngày" },
  { id: "30d", label: "30 ngày" },
  { id: "month", label: "Tháng này" },
  { id: "year", label: "Năm nay" },
  { id: "custom", label: "Tùy chọn" },
];

export function DateRangeFilter({
  range,
  fromInput,
  toInput,
}: DateRangeFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [from, setFrom] = useState(fromInput);
  const [to, setTo] = useState(toInput);

  function selectPreset(preset: DateRangePreset) {
    if (preset === "custom") {
      router.push(`${pathname}?range=custom&from=${from}&to=${to}`);
      return;
    }
    router.push(`${pathname}?range=${preset}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    router.push(`${pathname}?range=custom&from=${from}&to=${to}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#102B50]/10 bg-white p-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPreset(p.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              range === p.id
                ? "bg-[#102B50] text-white"
                : "text-[#102B50]/75 hover:bg-[#F4F7FB]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {range === "custom" && (
        <form onSubmit={applyCustom} className="flex items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 rounded-lg border border-[#102B50]/15 bg-white px-2 text-xs"
          />
          <span className="text-xs text-[#102B50]/60">→</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 rounded-lg border border-[#102B50]/15 bg-white px-2 text-xs"
          />
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#43C8F5] px-3 text-xs font-bold text-[#07172B] cursor-pointer"
          >
            Áp dụng
          </button>
        </form>
      )}
    </div>
  );
}
