import { createHash } from "node:crypto";
import { handle } from "@/lib/api";
import { startJourney } from "@/lib/db";

export async function POST(req: Request) {
  return handle(req, async ({ resolution, pickId }) => {
    // IP는 저장하지 않는다. 날짜와 비밀값을 섞은 해시만 하루 동안 둔다.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const day = new Date().toISOString().slice(0, 10);
    const hash = createHash("sha256").update(`${ip}|${day}|${process.env.SUPABASE_SECRET_KEY ?? ""}`).digest("hex");
    return startJourney(String(resolution), Number(pickId) || 0, hash);
  });
}
