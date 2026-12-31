export type DateRangePreset =
  | "today"
  | "7d"
  | "30d"
  | "month"
  | "year"
  | "custom";

export interface ParsedDateRange {
  range: DateRangePreset;
  startIso: string;
  endIso: string;
  fromInput: string;
  toInput: string;
  label: string;
}

export function parseDateRangeParams(params: {
  range?: string;
  from?: string;
  to?: string;
}): ParsedDateRange {
  const now = new Date();
  const range = (
    ["today", "7d", "30d", "month", "year", "custom"].includes(
      params.range ?? ""
    )
      ? params.range
      : "30d"
  ) as DateRangePreset;

  let start = new Date(now);
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);
  let label = "30 ngày gần nhất";

  if (range === "today") {
    start.setHours(0, 0, 0, 0);
    label = "Hôm nay";
  } else if (range === "7d") {
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    label = "7 ngày gần nhất";
  } else if (range === "30d") {
    start.setDate(now.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    label = "30 ngày gần nhất";
  } else if (range === "month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    label = "Tháng hiện tại";
  } else if (range === "year") {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    label = "Năm hiện tại";
  } else if (range === "custom" && params.from && params.to) {
    const parsedFrom = new Date(`${params.from}T00:00:00`);
    const parsedTo = new Date(`${params.to}T23:59:59.999`);
    if (!Number.isNaN(parsedFrom.getTime()) && !Number.isNaN(parsedTo.getTime())) {
      start = parsedFrom;
      end = parsedTo;
      label = `${params.from} → ${params.to}`;
    }
  }

  return {
    range,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    fromInput: start.toISOString().slice(0, 10),
    toInput: end.toISOString().slice(0, 10),
    label,
  };
}
