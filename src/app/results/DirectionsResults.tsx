import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { SignalBadge } from "@/components/SignalBadge";
import { CopyTitles } from "./CopyTitles";
import { COPY, type DirectionCardView, type ResultsView, type RoleRow } from "./directions-view";

/** Quoted answers shown before « Voir les N autres réponses ». */
const QUOTES_SHOWN = 2;

function Quote({ q }: { q: string }) {
  return <blockquote className="border-l-2 border-navy pl-3 text-[15px] leading-relaxed text-navy">{q}</blockquote>;
}

/**
 * /results body under the title band (bleu nuit redesign, screens 5 and 6 of
 * docs/design/2026-12-20_bleu-nuit-mockups.html). Renders the view model and
 * nothing else: every string comes from directions-view.ts. First direction
 * open (surface, header strip on --step), the others folded on --step.
 * Blue only on what taps; the tags and the quote rule are ink.
 */

const PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn bg-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-blue/90";
const SECONDARY = "inline-flex min-h-11 items-center gap-1 text-sm font-medium text-blue hover:underline";
const SUMMARY_RESET = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

function External() {
  return (
    <>
      <ExternalLink size={13} strokeWidth={1.5} aria-hidden />
      <span className="sr-only">(nouvel onglet)</span>
    </>
  );
}

function Role({ r, first }: { r: RoleRow; first?: boolean }) {
  return (
    <li className={`py-2.5 ${first ? "" : "border-t border-border"}`}>
      <div className="flex items-start justify-between gap-3">
        <Link href={r.href} className="text-sm font-medium text-navy hover:text-blue hover:underline">
          {r.title}
        </Link>
        <span className="shrink-0 pt-0.5">
          <SignalBadge signal={r.signal} />
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted">{r.sector}</p>
      {r.skillLine && <p className="mt-0.5 text-xs text-text">{r.skillLine}</p>}
      {r.excludedButSurfaced && (
        <p className="mt-0.5 text-xs text-faible">
          Vous avez écarté ce métier, mais votre profil y colle fort : on le montre quand même.
        </p>
      )}
    </li>
  );
}

/**
 * The card's one primary action. One live France Travail search per starter
 * role and chosen zone (no single search covers several ROME codes), so the
 * button opens that list; with one link it goes straight there.
 */
function OffersButton({ links }: { links: DirectionCardView["ftLinks"] }) {
  if (links.length === 0) return null;
  if (links.length === 1) {
    return (
      <a href={links[0].href} target="_blank" rel="noopener noreferrer" className={PRIMARY}>
        {COPY.offersButton}
        <External />
      </a>
    );
  }
  return (
    <details className="group/offers">
      <summary className={`${SUMMARY_RESET} ${PRIMARY}`}>
        {COPY.offersButton}
        <ChevronDown size={16} strokeWidth={1.75} aria-hidden className="transition-transform group-open/offers:rotate-180" />
      </summary>
      <p className="mt-2 text-xs text-muted">Offres actuelles sur francetravail.fr :</p>
      <ul>
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-blue hover:underline">
              {l.label}
              <External />
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function DirectionCard({ c }: { c: DirectionCardView }) {
  return (
    <details
      open={c.open}
      className="group overflow-hidden rounded-card border border-transparent bg-step open:border-border open:bg-surface"
    >
      <summary className={`${SUMMARY_RESET} block px-4 py-3 group-open:bg-step`}>
        {c.tag && <p className="text-xs font-medium text-navy">{c.tag.text}</p>}
        <div className="mt-0.5 flex items-start justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold leading-snug text-navy">{c.name}</h3>
          <ChevronDown
            size={18}
            strokeWidth={1.5}
            aria-hidden
            className="mt-1 shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </div>
        <p className="mt-0.5 text-sm text-muted group-open:hidden">{c.summary}</p>
      </summary>

      <div className="space-y-3 px-4 pb-4 pt-3">
        {/* Two quotes in view (the approved mockup shows one); the rest one tap away, never dropped. */}
        {c.quotes.slice(0, QUOTES_SHOWN).map((q) => (
          <Quote key={q} q={q} />
        ))}
        {c.quotes.length > QUOTES_SHOWN && (
          <details className="group/q">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm text-blue hover:underline [&::-webkit-details-marker]:hidden">
              {c.quotes.length - QUOTES_SHOWN === 1 ? "Voir l'autre réponse" : `Voir les ${c.quotes.length - QUOTES_SHOWN} autres réponses`}
              <ChevronDown size={14} strokeWidth={1.75} aria-hidden className="transition-transform group-open/q:rotate-180" />
            </summary>
            <div className="space-y-3 pt-1">
              {c.quotes.slice(QUOTES_SHOWN).map((q) => (
                <Quote key={q} q={q} />
              ))}
            </div>
          </details>
        )}
        {c.why && <p className="text-sm leading-relaxed text-text">{c.why}</p>}

        <div>
          <p className="text-xs text-muted">{COPY.rolesTitle}</p>
          <ul>
            {c.roles.map((r, i) => (
              <Role key={r.romeCode} r={r} first={i === 0} />
            ))}
          </ul>
          {c.skillNote && <p className="mt-1 text-xs text-text">{c.skillNote}</p>}
        </div>

        <OffersButton links={c.ftLinks} />

        {(c.moreLabel || c.copyTitles.length > 0) && (
          <div className="flex flex-wrap gap-x-5">
            {c.moreLabel && (
              <details className="group/more open:basis-full">
                <summary className={`${SUMMARY_RESET} ${SECONDARY}`}>
                  {c.moreLabel}
                  <ChevronDown size={15} strokeWidth={1.5} aria-hidden className="transition-transform group-open/more:rotate-180" />
                </summary>
                <ul>
                  {c.moreRoles.map((r, i) => (
                    <Role key={r.romeCode} r={r} first={i === 0} />
                  ))}
                </ul>
              </details>
            )}
            {c.copyTitles.length > 0 && (
              <details className="group/copy open:basis-full">
                <summary className={`${SUMMARY_RESET} ${SECONDARY}`}>
                  {COPY.copyLink}
                  <ChevronDown size={15} strokeWidth={1.5} aria-hidden className="transition-transform group-open/copy:rotate-180" />
                </summary>
                <p className="mb-1.5 text-xs text-muted">{COPY.copyTitle}</p>
                <CopyTitles titles={c.copyTitles} label={COPY.copyButton} copiedLabel={COPY.copied} />
              </details>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

function Others({ others }: { others: NonNullable<ResultsView["others"]> }) {
  return (
    <>
      {/* Only the faible count left: the line alone, no « (0) » link (decision 2026-11-23). */}
      {!others.label && others.faible && <p className="text-xs text-muted">{others.faible}</p>}
      {others.label && (
        <details open={others.open} className="group">
          <summary className={`${SUMMARY_RESET} ${SECONDARY}`}>
            {others.label}
            <ChevronDown size={15} strokeWidth={1.5} aria-hidden className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-1 rounded-card border border-border bg-surface px-4">
            {others.rows.map((r, i) => (
              <Role key={r.romeCode} r={r} first={i === 0} />
            ))}
          </ul>
          {others.skillNote && <p className="mt-2 text-xs text-text">{others.skillNote}</p>}
          {others.faible && <p className="mt-2 text-xs text-muted">{others.faible}</p>}
        </details>
      )}
    </>
  );
}

export function DirectionsResults({ view, feedback }: { view: ResultsView; feedback: boolean }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {view.answersNote && <p className="text-sm leading-relaxed text-text">{view.answersNote}</p>}

      {view.directions.length > 0 && (
        <section className="space-y-2.5" aria-label="Directions">
          {view.directions.map((c) => (
            <DirectionCard key={c.capacity} c={c} />
          ))}
        </section>
      )}

      {view.others && <Others others={view.others} />}

      {/* 0 directions, no seed yet (existing rule): the one step that sharpens the result. */}
      {view.fallback?.seedHref && (
        <section className="space-y-2 rounded-card bg-step p-4">
          <h2 className="font-serif text-base font-semibold text-navy">{COPY.seedBlockTitle}</h2>
          <p className="text-sm leading-relaxed text-text">{COPY.seedBlockText}</p>
          <Link href={view.fallback.seedHref} className={PRIMARY}>
            {COPY.addSeed}
          </Link>
        </section>
      )}

      {feedback && (
        <div className="rounded-card bg-step p-4">
          <p className="text-sm leading-relaxed text-navy">{COPY.feedbackPrompt}</p>
          <a href="#avis" className={SECONDARY}>
            {COPY.feedbackButton}
          </a>
        </div>
      )}
    </div>
  );
}
