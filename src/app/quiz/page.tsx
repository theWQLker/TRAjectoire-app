import { QuizFlow } from "./QuizFlow";
import { QuitLink } from "./QuitLink";
import { SiteHeader } from "@/components/SiteHeader";
import { getSessionStore } from "@/lib/quiz/session-store";
import { currentAnswers, type Answers } from "@/lib/quiz/build-inventory";

export const metadata = { title: "Quiz | Trajectoire" };

/**
 * `?reprendre=<session>`: the quiz again with that session's answers kept,
 * opened where it stopped (./pages.ts startOf): the seed step when no seed was
 * picked (the results page's "Ajouter ce que vous avez déjà fait" link), else
 * the first page with an unanswered question. Submitting makes a new session;
 * the old one is not changed. An unknown id is a fresh quiz. Without it, a
 * draft saved on this device is offered (./draft.ts, client side).
 */
async function resumeAnswers(id: string | undefined): Promise<Answers | undefined> {
  if (!id) return undefined;
  try {
    const answers = (await getSessionStore().get(id))?.answers;
    return answers && currentAnswers(answers);
  } catch {
    return undefined;
  }
}

export default async function QuizPage({ searchParams }: { searchParams: Promise<{ reprendre?: string }> }) {
  const initialAnswers = await resumeAnswers((await searchParams).reprendre);
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader right={<QuitLink />} />
      {/* The progress band (bleu nuit) is the quiz's title band: QuizFlow draws it
          full width, then its own centred column (DESIGN_SPEC_BLEU_NUIT.md §4). */}
      <main className="w-full flex-1 pb-8">
        <QuizFlow initialAnswers={initialAnswers} />
      </main>
    </div>
  );
}
