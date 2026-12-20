import { type ReactNode } from "react";

/**
 * The title band under the header (DESIGN_SPEC_BLEU_NUIT.md §3): bleu nuit
 * ground, the page h1 and its one lead line. Every page has exactly one.
 * Nothing blue and nothing signal-coloured goes in here (contrast).
 */
export function PageBand({
  title,
  lead,
  kicker,
  children,
  size = "page",
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** Small line above the title (the job page's direction name). */
  kicker?: ReactNode;
  children?: ReactNode;
  size?: "page" | "hero";
}) {
  return (
    <div className="bg-field text-on-field-2">
      <div className={`mx-auto w-full max-w-5xl px-4 sm:px-6 ${size === "hero" ? "pb-12 pt-10 sm:pb-14 sm:pt-16" : "pb-6 pt-5 sm:pb-8 sm:pt-7"}`}>
        <div className={size === "hero" ? "max-w-4xl" : "max-w-2xl"}>
          {kicker && <p className="mb-1 text-sm text-on-field-2">{kicker}</p>}
          <h1
            className={`font-serif font-semibold tracking-[-0.02em] text-on-field ${
              size === "hero" ? "text-[clamp(2.25rem,7vw,5.25rem)] leading-[1.02]" : "text-[26px] leading-[1.12] sm:text-[32px]"
            }`}
          >
            {title}
          </h1>
          {lead && <p className={`mt-2 text-on-field-2 ${size === "hero" ? "max-w-2xl text-base sm:text-xl" : "text-sm sm:text-base"}`}>{lead}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
