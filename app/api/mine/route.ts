import { handle, isToken } from "@/lib/api";
import { getJourney } from "@/lib/db";
import { phaseOf } from "@/lib/ticket";

/** 저장해 둔 표들의 오늘 상태. 없는 표는 null. 토큰은 로그에 남지 않게 본문으로 받는다. */
export async function POST(req: Request) {
  return handle(req, async ({ tokens }) => {
    if (!Array.isArray(tokens)) return null;
    const tickets = await Promise.all(tokens.slice(0, 4).map(async (token) => {
      const j = isToken(token) ? await getJourney(token) : null;
      return j && { phase: phaseOf(j.tickets.at(-1)!, j.today) };
    }));
    return { tickets };
  });
}
