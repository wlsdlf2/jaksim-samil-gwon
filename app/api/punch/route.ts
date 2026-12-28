import { handle, isToken } from "@/lib/api";
import { punch } from "@/lib/db";

export async function POST(req: Request) {
  return handle(req, async ({ token }) => (isToken(token) ? punch(token) : null));
}
