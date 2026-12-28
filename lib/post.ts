/** 서버에 보내고, 실패하면 화면에 그대로 보여 줄 말을 던진다. */
export async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new Error("연결이 끊겼습니다. 인터넷을 확인하고 다시 눌러 주세요.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
  return data as T;
}
