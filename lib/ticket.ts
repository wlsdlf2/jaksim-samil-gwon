import type { Ticket } from "./types";

const DAY = 86_400_000;
const at = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** 며칠째인지. 시작 전이면 0 이하, 끝났으면 4 이상. */
export const dayOf = (t: Ticket, today: string) => Math.round((at(today) - at(t.start_date)) / DAY) + 1;
export const punched = (t: Ticket, day: number) => (t.punches & (1 << (day - 1))) !== 0;
export const punchCount = (t: Ticket) => [1, 2, 3].filter((d) => punched(t, d)).length;

export type Phase = "waiting" | "open" | "done-today" | "decide";
export function phaseOf(t: Ticket, today: string): Phase {
  const day = dayOf(t, today);
  if (day < 1) return "waiting";
  if (day > 3 || (day === 3 && punched(t, 3))) return "decide";
  return punched(t, day) ? "done-today" : "open";
}

/** 3일권 122장이면 366일. 그 안에서는 몇 장 가운데 몇째인지 보여 준다. */
export const seqLabel = (seq: number) => (seq <= 122 ? `${seq}장째 / 122장` : `${seq}장째`);

/** 표의 n일차 날짜를 "1월 5일"로 */
export function dateLabel(t: Ticket, day: number) {
  const d = new Date(at(t.start_date) + (day - 1) * DAY);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}
export const isoDay = (t: Ticket, day: number) =>
  new Date(at(t.start_date) + (day - 1) * DAY).toISOString().slice(0, 10);
