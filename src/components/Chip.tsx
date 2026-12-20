import { type ReactNode } from "react";

/**
 * Small pill. Consolidates the ad-hoc pills scattered across AdCard / quiz.
 *  - neutral: hairline border (contract type, meta)
 *  - skill:   --step ground, ink text (a labelled offer competence — NEVER a raw code).
 *             Not blue: blue means « tap » (DESIGN_SPEC_BLEU_NUIT.md §1).
 *  - count:   muted count badge
 */
const VARIANT = {
  neutral: "border border-border text-muted",
  skill: "bg-step text-navy",
  count: "bg-bg text-muted",
} as const;

export function Chip({
  children,
  variant = "neutral",
}: {
  children: ReactNode;
  variant?: keyof typeof VARIANT;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${VARIANT[variant]}`}
    >
      {children}
    </span>
  );
}
