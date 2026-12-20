import Link from "next/link";
import { CATEGORIES } from "../../config/quiz";
import { QUIZ_PAGES } from "@/app/quiz/pages";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBand } from "@/components/PageBand";

/**
 * Home (DESIGN_SPEC_BLEU_NUIT.md §4, screens 1 and 2). One action into the
 * quiz, the length announced before starting, a plain three-item « how it
 * works » panel. Honest content only: no invented number, no auth. The two
 * counts below come from the quiz config, never typed.
 */

/** Required questions: the scenes (quick-picks are optional). */
const QUESTION_COUNT = CATEGORIES.reduce((n, c) => n + c.scenes.length, 0);
const PAGE_COUNT = QUIZ_PAGES.length;

const FACTS = [
  `${QUESTION_COUNT} questions`,
  `${PAGE_COUNT} pages`,
  "Sans compte",
  "Reprise possible",
];

const HOW = [
  { t: "Vos preuves", d: "Emploi, stage, bénévolat : ce que vous avez vraiment fait." },
  { t: "Le marché", d: "Les offres en ligne, croisées avec votre profil." },
  { t: "Les issues", d: "Des directions et des métiers, pas un score. Vous gardez la décision." },
];

export default function Landing() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader right={<Link href="/quiz" className="inline-flex min-h-11 items-center">Commencer</Link>} />

      <PageBand
        size="hero"
        title={
          <>
            <span className="sm:block">Vos preuves,</span> face au marché.
          </>
        }
        lead="Un questionnaire sur ce que vous avez réellement fait. Trajectoire en tire des métiers, chacun relié aux offres France Travail de votre zone."
      >
        <ul className="mt-5 flex flex-wrap gap-1.5 sm:mt-6">
          {FACTS.map((f) => (
            <li key={f} className="rounded bg-white/12 px-2.5 py-1 text-sm text-on-field sm:px-3 sm:py-1.5 sm:text-base">
              {f}
            </li>
          ))}
        </ul>
      </PageBand>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-12">
        <div className="grid items-start gap-8 md:grid-cols-[1.35fr_1fr] md:gap-16">
          <div>
            <Link
              href="/quiz"
              className="flex min-h-11 w-full items-center justify-center rounded-btn bg-blue px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-blue/90 sm:inline-flex sm:w-auto sm:text-lg"
            >
              Commencer
            </Link>
            <p className="mt-3 text-sm text-muted sm:text-base">
              Vous pouvez quitter et reprendre sur cet appareil.
            </p>
          </div>

          <ul className="divide-y divide-border rounded-[var(--radius-lg)] bg-step px-5 py-1 sm:px-7">
            {HOW.map(({ t, d }) => (
              <li key={t} className="py-4 sm:py-5">
                <h2 className="font-serif text-lg text-navy sm:text-xl">{t}</h2>
                <p className="mt-0.5 text-[15px] text-text sm:text-base">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-muted sm:px-6 sm:py-8 md:flex-row md:justify-between md:gap-8">
          <p>
            Trajectoire ne produit aucun score de compatibilité. Chaque métier
            proposé renvoie aux offres France Travail en ligne. Vous décidez par
            vous-même.
          </p>
          <p className="shrink-0">Source : France Travail, ROME</p>
        </div>
      </footer>
    </div>
  );
}
