import { parseDate } from "chrono-node";
import type { Recurrence } from "./types";

export interface ParsedTime {
  hour: number;
  minute: number;
  date?: Date;
}

export function parseTime(input: string, ref: Date = new Date()): ParsedTime {
  const trimmed = input.trim();
  const hhmm = trimmed.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (hhmm) {
    let h = parseInt(hhmm[1], 10);
    const m = parseInt(hhmm[2], 10);
    const mer = hhmm[3]?.toLowerCase();
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    if (h < 0 || h > 23 || m < 0 || m > 59) {
      throw new Error(`invalid time: ${input}`);
    }
    return { hour: h, minute: m };
  }
  const hOnly = trimmed.match(/^(\d{1,2})\s*(am|pm)$/i);
  if (hOnly) {
    let h = parseInt(hOnly[1], 10);
    const mer = hOnly[2].toLowerCase();
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    if (h < 0 || h > 23) throw new Error(`invalid time: ${input}`);
    return { hour: h, minute: 0 };
  }
  const parsed = parseDate(input, ref, { forwardDate: true });
  if (!parsed) throw new Error(`could not parse time: "${input}"`);
  return { hour: parsed.getHours(), minute: parsed.getMinutes(), date: parsed };
}

const DAY_NAMES: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

export function parseRecurrence(input: string | undefined, parsed: ParsedTime): Recurrence {
  if (!input || input === "daily") return { kind: "daily" };
  const lower = input.trim().toLowerCase();
  if (lower === "once") {
    if (!parsed.date) {
      const d = new Date();
      d.setHours(parsed.hour, parsed.minute, 0, 0);
      if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
      return { kind: "once", date: d.toISOString() };
    }
    return { kind: "once", date: parsed.date.toISOString() };
  }
  if (lower === "weekdays") return { kind: "weekdays" };
  if (lower === "weekends") return { kind: "weekends" };
  const parts = lower.split(",").map((s) => s.trim()).filter(Boolean);
  const days = new Set<number>();
  for (const p of parts) {
    const d = DAY_NAMES[p];
    if (d === undefined) throw new Error(`unknown recurrence: "${input}"`);
    days.add(d);
  }
  if (days.size === 0) throw new Error(`empty recurrence: "${input}"`);
  return { kind: "days", weekdays: Array.from(days).sort() };
}

export function recurrenceToWeekdays(rec: Recurrence): number[] | null {
  switch (rec.kind) {
    case "daily":
      return null;
    case "weekdays":
      return [1, 2, 3, 4, 5];
    case "weekends":
      return [0, 6];
    case "days":
      return rec.weekdays;
    case "once":
      return null;
  }
}

export function describeRecurrence(rec: Recurrence): string {
  switch (rec.kind) {
    case "once": {
      const d = new Date(rec.date);
      return `once @ ${d.toLocaleString()}`;
    }
    case "daily":
      return "every day";
    case "weekdays":
      return "weekdays (mon-fri)";
    case "weekends":
      return "weekends (sat-sun)";
    case "days": {
      const names = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
      return rec.weekdays.map((d) => names[d]).join(",");
    }
  }
}

export function formatHHMM(h: number, m: number): string {
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
