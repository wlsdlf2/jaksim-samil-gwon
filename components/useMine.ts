"use client";
import { useEffect, useState } from "react";
import { readMine, type Mine } from "@/lib/mine";

/** 이 브라우저에 저장된 표. 서버에서 그릴 때는 비어 있고, 목록이 바뀌면 따라 바뀐다. */
export function useMine() {
  const [mine, setMine] = useState<Mine[]>([]);
  useEffect(() => {
    const read = () => setMine(readMine());
    read();
    addEventListener("mine", read);
    addEventListener("storage", read);
    return () => {
      removeEventListener("mine", read);
      removeEventListener("storage", read);
    };
  }, []);
  return mine;
}
