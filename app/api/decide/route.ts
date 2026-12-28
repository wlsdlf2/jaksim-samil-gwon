import { handle, isToken } from "@/lib/api";
import { decide } from "@/lib/db";

export async function POST(req: Request) {
  return handle(req, async ({ token, action, pickId }) =>
    isToken(token) ? decide(token, String(action), Number(pickId) || null) : null);
}
