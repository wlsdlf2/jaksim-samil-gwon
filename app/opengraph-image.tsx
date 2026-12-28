import { ogSize, ticketImage } from "@/lib/og";
import { stock } from "@/lib/resolutions";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "작심삼일권: 새해 결심, 3일치만 끊으세요";

export default function Image() {
  return ticketImage({ stock: stock.read, title: "작심삼일권", name: "새해 결심, 3일치만 끊으세요", foot: "운동, 가계부, 외국어, 독서" });
}
