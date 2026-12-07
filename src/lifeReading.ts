/**
 * Faceface's short life reading: culturally styled, explicitly speculative
 * interpretations for currently source-checked PARTIAL APPEARANCE parallels.
 *
 * The old book has NOT been verified as describing any given user's past,
 * personal temperament or future. Past and future prose here is ORIGINAL
 * editorial storytelling, NOT a quotation or historical prediction from
 * the source. No invented past event, diagnosis, or factual certainty.
 */
import type { Language } from "./i18n.ts";

export type LifeReadingCard = {
  sourceCardId: string;
  title: string;
  temperament: string;
  retrospective: string;
  outlook: string;
  attribution: "speculative-modern-reading";
};

type Text = Omit<LifeReadingCard,"sourceCardId"|"attribution">;
import content from "./knowledge/report-content-v1.json" with { type: "json" };
const interpretations: Record<string, Record<Language, Text> | null> =
  Object.fromEntries(content.cards.map(card => [card.id, card.life]));


export function buildSpeculativeLifeReading(
  sourceCardIds: string[], language: Language
): LifeReadingCard[] {
  return [...new Set(sourceCardIds)].slice(0,3).flatMap(sourceCardId => {
    const text=interpretations[sourceCardId]?.[language];
    return text?[{sourceCardId,...text,attribution:"speculative-modern-reading" as const}]:[];
  });
}
