import { fail, isToken } from "@/lib/api";
import { getJourney } from "@/lib/db";
import { siteUrl } from "@/lib/links";
import { findResolution } from "@/lib/resolutions";
import { isoDay } from "@/lib/ticket";

const esc = (s: string) => s.replace(/([\\;,])/g, "\\$1");

/** 3일 동안 저녁 9시에 울리는 캘린더 파일 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  const journey = isToken(token) ? await getJourney(token) : null;
  if (!journey) return fail("이 주소의 표를 찾을 수 없습니다.", 404);
  const ticket = journey.tickets.at(-1)!;
  const r = findResolution(journey.resolution)!;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const events = [1, 2, 3].flatMap((day) => {
    const date = isoDay(ticket, day).replaceAll("-", "");
    return [
      "BEGIN:VEVENT",
      `UID:${journey.share_id}-${ticket.seq}-${day}@samil`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T120000Z`, // 한국 시간 21시
      `DTEND:${date}T121500Z`,
      `SUMMARY:${esc(`${r.label} 3일권 ${day}일차: ${r.tasks[day - 1]}`)}`,
      `DESCRIPTION:${esc(ticket.pick.name)}\\n${siteUrl}/t/${token}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:3일권", "TRIGGER:PT0M", "END:VALARM",
      "END:VEVENT",
    ];
  });
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//samil//KO", ...events, "END:VCALENDAR", ""].join("\r\n");
  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="samil.ics"' },
  });
}
