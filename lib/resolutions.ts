import data from "@/config/resolutions.json";

export type Resolution = (typeof data)[number];
export const resolutions: Resolution[] = data;
export const findResolution = (key: string) => resolutions.find((r) => r.key === key);

/** 표 종이색. 화면과 공유 이미지가 같은 값을 쓴다. */
export const stock: Record<string, string> = {
  move: "#ffb8a8", money: "#bfe5b5", lang: "#b4d6f6", read: "#ffe07a",
};
export const INK = "#17274a";
