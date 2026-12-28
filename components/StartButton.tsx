"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "@/lib/post";

export function StartButton({ resolution, pickId, name, quiet = false }: { resolution: string; pickId: number; name: string; quiet?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setBusy(true);
    setError("");
    try {
      const { token } = await post<{ token: string }>("/api/start", { resolution, pickId });
      router.push(`/t/${token}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <>
      <button className={quiet ? "btn quiet" : "btn"} onClick={start} disabled={busy} aria-label={`${name}, 3일권 끊기`}>
        {busy ? "끊는 중" : "3일권 끊기"}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
