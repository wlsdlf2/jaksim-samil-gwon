import { DbError } from "./db";

const MESSAGES: Record<string, string> = {
  bad_pick: "고른 추천을 찾을 수 없습니다. 새로고침한 뒤 다시 골라 주세요.",
  too_many: "오늘 이 인터넷 주소에서 끊을 수 있는 표를 다 썼습니다. 내일 다시 끊어 주세요.",
};

export const isToken = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{32}$/.test(v);
export const fail = (message: string, status: number) => Response.json({ error: message }, { status });

/** 본문을 읽고 처리한다. DB가 거절한 이유는 사람이 읽을 말로 바꾼다. */
export async function handle(req: Request, run: (body: Record<string, unknown>) => Promise<unknown>) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail("요청을 읽지 못했습니다.", 400);
    const result = await run(body);
    return result ? Response.json(result) : fail("이 주소의 표를 찾을 수 없습니다.", 404);
  } catch (e) {
    const known = e instanceof DbError && Object.keys(MESSAGES).find((k) => e.message.includes(k));
    if (known) return fail(MESSAGES[known], known === "too_many" ? 429 : 400);
    console.error(e);
    return fail("저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.", 503);
  }
}
