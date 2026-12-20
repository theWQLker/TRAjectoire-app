import { type Signal, SIGNAL_LABEL } from "@/lib/ui";

/**
 * The signal gauge (P0-B): three dots and the word beside them, ●●● fort,
 * ●●○ moyen, ●○○ faible, in the signal's own colour (DESIGN_SPEC_BLEU_NUIT.md
 * §1: those three colours mean the signal and nothing else). The word always
 * carries the tier, so colour is never the only cue. Never a percentage, a
 * score or "correspondance". Never placed on --field (contrast).
 * The tier comes from the rarity-weighted thresholds (engine/coverage.ts).
 */
const FILLED: Record<Signal, number> = { fort: 3, moyen: 2, faible: 1 };
const TONE: Record<Signal, string> = {
  fort: "text-fort border-fort bg-fort",
  moyen: "text-moyen border-moyen bg-moyen",
  faible: "text-faible border-faible bg-faible",
};

export function SignalBadge({ signal }: { signal: Signal }) {
  const filled = FILLED[signal];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${TONE[signal].split(" ")[0]}`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`size-2 rounded-full border ${TONE[signal].split(" ")[1]} ${i < filled ? TONE[signal].split(" ")[2] : "bg-transparent"}`}
          />
        ))}
      </span>
      <span>
        <span className="sr-only">Signal </span>
        {SIGNAL_LABEL[signal]}
      </span>
    </span>
  );
}
