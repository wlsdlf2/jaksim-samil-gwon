export type Mine = { token: string; label: string; stock: string };
const KEY = "samil-tickets";

// 저장소를 막아 둔 브라우저에서는 조용히 넘어간다. 표는 주소로도 열 수 있다.
export function readMine(): Mine[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export function saveMine(item: Mine) {
  try {
    localStorage.setItem(KEY, JSON.stringify([item, ...readMine().filter((m) => m.token !== item.token)].slice(0, 4)));
    dispatchEvent(new Event("mine"));
  } catch {}
}
export function dropMine(token: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(readMine().filter((m) => m.token !== token)));
    dispatchEvent(new Event("mine"));
  } catch {}
}
