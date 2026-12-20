import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBand } from "@/components/PageBand";
import { getOfferSource } from "@/lib/offers";
import { romeTitles } from "@/lib/rome/appellations";
import { COPY, STARTER_ROLES, buildResultsView } from "./directions-view";
import { DirectionsResults } from "./DirectionsResults";
import { FeedbackForm } from "./FeedbackForm";
import { ADD_EXPERIENCE_LINK, NO_ROLES_LINE, directionHref, loadResults, suppressedLabel } from "./display";
import { coverageDisclosure, marketScopeLine, romeCredit } from "@/lib/ui";

export const dynamic = "force-dynamic"; // reads seams at request time

const PRIMARY =
  "inline-flex min-h-11 items-center justify-center rounded-btn bg-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-blue/90";

/** The quiz again from its seed step, with this session's answers kept. */
function seedHref(sessionId: string | undefined): string {
  return sessionId ? `/quiz?reprendre=${encodeURIComponent(sessionId)}` : "/quiz";
}

/** No role at all: the first clause of George's no-role line (2026-11-23) heads the band. */
const NO_ROLES_TITLE = "Pas encore de métier à vous proposer";

/**
 * Everything that needs the engine, title band included: its h1 depends on the
 * result (bleu nuit redesign, screens 5–7). Streams in after the header.
 */
async function ResultsBody({ sessionId }: { sessionId: string | undefined }) {
  const loaded = await loadResults(sessionId);
  const { results, fromQuiz } = loaded;
  const [directions, coverage] = await Promise.all([loaded.directions(), getOfferSource().coverage()]);
  const selected = results.inventory.constraints.departements ?? [results.inventory.constraints.departement];
  const starters = directions.directions.flatMap((d) => d.roles.slice(0, STARTER_ROLES).map((m) => m.role.romeCode));
  const titles = await romeTitles(starters, 2);
  const view = buildResultsView({
    directions,
    answers: loaded.answers,
    inventoryCodes: new Set(results.inventory.competenceCodes),
    selected,
    titles: titles.titles,
    roleHref: (code) => directionHref(code, sessionId),
    seedHref: seedHref(fromQuiz ? sessionId : undefined),
    sample: !fromQuiz,
  });
  const disclosure = coverageDisclosure(selected, coverage);
  const feedback = fromQuiz && !!sessionId;
  const scope = marketScopeLine(coverage);
  const noRoles = results.directions.length === 0;

  const band = noRoles
    ? { title: NO_ROLES_TITLE, lead: null }
    : view.heading
      ? { title: view.heading, lead: view.lead }
      : { title: view.fallback!.title, lead: view.fallback!.text };

  return (
    <>
      {/* The demo profile says so before anything else (screen 7). */}
      {!fromQuiz && (
        <div className="bg-step">
          <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
            <p className="max-w-2xl text-sm text-text">
              <b className="font-semibold text-navy">{COPY.sampleNotice}</b> {scope}
            </p>
            <Link href="/quiz" className={`${PRIMARY} mt-3`}>
              {COPY.sampleButton}
            </Link>
          </div>
        </div>
      )}

      <PageBand title={band.title} lead={band.lead} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {noRoles ? (
          // No role at all (decision 2026-11-23: never an empty page). The
          // nearest-roles fallback would point at nothing here, so the page
          // says why and offers the seed step.
          <div className="mx-auto max-w-2xl space-y-3">
            <p className="text-text">{NO_ROLES_LINE}</p>
            <Link href={seedHref(fromQuiz ? sessionId : undefined)} className="inline-flex min-h-11 items-center text-sm font-medium text-blue hover:underline">
              {ADD_EXPERIENCE_LINK}
            </Link>
          </div>
        ) : (
          <DirectionsResults view={view} feedback={feedback} />
        )}

        <div className="mx-auto mt-8 max-w-2xl space-y-6">
          {/* Held-back honesty line: counted, never silently dropped. */}
          {results.suppressed.length > 0 && (
            <p className="text-sm text-text">
              +{suppressedLabel(results.suppressed.length)}, non affichée
              {results.suppressed.length === 1 ? "" : "s"}.
            </p>
          )}

          {/* Feedback capture (V1): real quiz sessions only, never the demo profile. */}
          {feedback && (
            <div id="avis" className="scroll-mt-6">
              <FeedbackForm sessionId={sessionId!} />
            </div>
          )}

          <div className="space-y-1 text-xs text-muted">
            <p>{fromQuiz ? `D'après vos réponses. ${scope}` : "Exemple de résultats."}</p>
            {disclosure && <p>{disclosure}</p>}
            {titles.titles.size > 0 && <p>{romeCredit(titles.publishedOn)}</p>}
          </div>
        </div>
      </main>
    </>
  );
}

/** Shown while the engine runs. States what is happening, promises no time. */
function ResultsPending() {
  return (
    <div role="status" aria-live="polite">
      <PageBand title="Analyse en cours…" />
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-2xl space-y-2.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${i === 0 ? "h-48" : "h-20"} rounded-card bg-step`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Header right slot: back into the quiz with the answers kept, or a start. */
async function HeaderAction({ sessionId }: { sessionId: string | undefined }) {
  const { fromQuiz } = await loadResults(sessionId);
  return (
    <Link href={fromQuiz ? seedHref(sessionId) : "/quiz"} className="inline-flex min-h-11 items-center whitespace-nowrap hover:underline">
      {fromQuiz ? "Modifier mes réponses" : "Commencer"}
    </Link>
  );
}

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { session: sessionId } = await searchParams;

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader
        right={
          <Suspense fallback={<span className="min-h-11" />}>
            <HeaderAction sessionId={sessionId} />
          </Suspense>
        }
      />
      <Suspense fallback={<ResultsPending />}>
        <ResultsBody sessionId={sessionId} />
      </Suspense>
    </div>
  );
}
