/**
 * Contemporary, optional reflection prompts inspired by SOURCE-CHECKED
 * historical shape imagery. Not source quotations, personality evidence,
 * trait predictions, or user-specific facts.
 *
 * Deliberately keep them separate from the scan-verified historical gloss.
 */
import type { Language } from "./i18n";

export type EditorialReflection = {
  sourceCardId: string;
  theme: string;
  scene: string;
  question: string;
  practice: string;
  provenance: "modern-editorial-reflection";
};

type Narrative = Omit<EditorialReflection, "sourceCardId" | "provenance">;

import content from "./knowledge/report-content-v1.json" with { type: "json" };
const editorial: Record<string, Record<Language, Narrative> | null> =
  Object.fromEntries(content.cards.map(card => [card.id, card.editorial]));


export function modernReflectionForCard(cardId: string, language: Language): EditorialReflection | null {
  const content = editorial[cardId]?.[language];
  return content ? {
    sourceCardId: cardId,
    ...content,
    provenance: "modern-editorial-reflection"
  } : null;
}
