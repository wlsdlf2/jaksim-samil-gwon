"use client";
import { useState } from "react";

export function ShareButton({ url, text }: { url: string; text: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const full = new URL(url, location.href).href;
    if (navigator.share) {
      await navigator.share({ title: "작심삼일권", text, url: full }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${full}`);
      setNote("링크를 복사했습니다.");
    } catch {
      setNote(full);
    }
  }
  return (
    <>
      <button className="btn quiet" onClick={share}>친구에게 보여 주기</button>
      {note && <p className="note" role="status">{note}</p>}
    </>
  );
}
