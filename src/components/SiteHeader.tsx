import Link from "next/link";
import { type ReactNode } from "react";

/**
 * Shared header bar on bleu nuit (DESIGN_SPEC_BLEU_NUIT.md §3). Honest links
 * only, no login/signup. The `left` slot replaces the wordmark where a page
 * needs a back link (the job page); the `right` slot carries the one
 * contextual link a surface needs. Links on the bar are white, never blue:
 * blue is not readable on --field.
 */
export function SiteHeader({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="border-b border-white/10 bg-field text-on-field">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        {left ?? (
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-on-field">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-on-field text-xs font-semibold text-field">
              T
            </span>
            <span className="font-serif text-lg font-semibold">Trajectoire</span>
          </Link>
        )}
        {right ? (
          <div className="flex items-center gap-4 text-sm text-on-field [&_a]:text-on-field">{right}</div>
        ) : (
          <span className="text-sm text-on-field-2">Source : France Travail</span>
        )}
      </div>
    </header>
  );
}
