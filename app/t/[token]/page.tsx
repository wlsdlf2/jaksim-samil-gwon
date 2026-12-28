import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketDesk } from "@/components/TicketDesk";
import { isToken } from "@/lib/api";
import { getJourney, listPicks } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "내 3일권", robots: { index: false }, referrer: "no-referrer" };

export default async function MyTicket({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isToken(token)) notFound();
  const [journey, picks] = await Promise.all([getJourney(token), listPicks()]);
  if (!journey) notFound();
  return <TicketDesk token={token} initial={journey} picks={picks.filter((p) => p.resolution === journey.resolution)} />;
}
