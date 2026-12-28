export type Pick = {
  id: number; resolution: string; slug: string; name: string; week_start: string; position: number;
  ai_count: number; ai_total: number; question_slug: string; question_text: string;
  quote: string | null; quote_ai: string | null;
  trials_4w?: number | null; mentions_4w?: number | null; week_mentions?: number | null;
  questions?: { slug: string; text: string }[] | null;
};
export type Ticket = {
  seq: number; start_date: string; punches: number; outcome: "extend" | "switch" | null; pick: Pick;
};
export type Journey = { share_id: string; resolution: string; today: string; tickets: Ticket[] };
export type Board = {
  active: number; issued: number;
  resolutions: { resolution: string; ended: number; rate: number | null }[];
  picks: { pick_id: number; resolution: string; name: string; ended: number; rate: number }[];
};
