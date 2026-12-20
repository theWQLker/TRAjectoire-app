"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { CATEGORIES, SCENES_BY_ID, QUICK_PICKS_BY_ID, type Scene, type QuickPick, type Lean } from "../../../config/quiz";
import { SEED_ANSWER_KEY, EXCLUDE_ANSWER_KEY } from "@/lib/quiz/build-inventory";
import { SeedStep } from "./SeedStep";
import { submitQuiz } from "./actions";
import { CARD_LEVELS, NEUTRAL_LEVELS, QUIZ_PAGES, collapsedOf, missingOn, startOf } from "./pages";
import { clearDraft, loadDraft, saveDraft, setDraftState, storageWorks } from "./draft";
import { useOneTap } from "./one-tap";

/**
 * Config-driven quiz UI (PRD §5.4: no scene or option hardcoded here; every
 * prompt and statement comes from /config/quiz.ts).
 *
 * Layout: approved quiz-page mockup (docs/design/2026-11-22_quiz-page-mockup.html),
 * restyled « bleu nuit » (DESIGN_SPEC_BLEU_NUIT.md §4 screens 3 and 4).
 * The seed step first, then pages of at most 5 questions that never cross a
 * chapter (./pages.ts). One scene open at a time; each statement is its own
 * card with its intensity buttons inside, so one tap gives side and intensity.
 * The buttons map 1:1 to the six values the engine already reads; nothing here
 * scores. Answered scenes collapse to one line; the next one opens.
 *
 * One-tap variant (./one-tap.ts, off by default): the statement card is itself
 * the button and records « Plutôt »; reopening the scene shows « Un peu » /
 * « Plutôt » on the chosen card to adjust. Same six stored values.
 *
 * Draft (./draft.ts): every change is saved on this device; a fresh /quiz with
 * a saved draft offers to continue it (answering anything instead starts over);
 * submitting clears it. A ?reprendre=<session> link wins over the draft.
 */

type Answers = Record<string, string>;

const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-btn bg-blue px-5 text-[15px] font-medium text-white transition-colors hover:bg-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-60";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue";

/**
 * Submit feedback (P0-A): the action saves the session, then /results streams.
 * Reads the form's pending state, so a second click can't post twice.
 */
function SubmitDirections() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={PRIMARY}>
      {pending ? (
        <>
          <LoaderCircle size={16} strokeWidth={1.75} className="animate-spin motion-reduce:animate-none" />
          Analyse en cours…
        </>
      ) : (
        <>
          Voir mes directions
          <ArrowRight size={16} strokeWidth={1.5} />
        </>
      )}
    </button>
  );
}

function SubmitEarly() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`text-blue hover:underline disabled:no-underline disabled:opacity-60 ${FOCUS}`}>
      {pending ? "analyse en cours…" : "voir vos résultats maintenant"}
    </button>
  );
}

/** Announces the pending submit to screen readers. */
function PendingNotice() {
  const { pending } = useFormStatus();
  return (
    <p role="status" aria-live="polite" className="sr-only">
      {pending ? "Analyse en cours…" : ""}
    </p>
  );
}

/**
 * The progress band on bleu nuit, under the header (spec §4 screens 3 and 4).
 * White on --field only: nothing blue, no signal colour. The seed counts as
 * step 1, so `step` runs 1..total.
 */
function ProgressBand({
  title,
  position,
  detail,
  step,
  total,
  heading,
}: {
  title: string;
  /** « Étape 1 sur 12 » / « Page 2 sur 12 »: its own node, so it reads as one phrase. */
  position: string;
  detail: string;
  step: number;
  total: number;
  /** The chapter title is the page's h1 on question pages; the seed step has its own h1. */
  heading: boolean;
}) {
  const Title = heading ? "h1" : "p";
  return (
    <div className="bg-field text-on-field-2">
      <div className="mx-auto w-full max-w-2xl px-4 pb-4 pt-3 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-[13px]">
          <Title className="text-sm font-semibold text-on-field">
            {title}
          </Title>
          <p className="text-on-field-2">
            <span>{position}</span>, {detail}
          </p>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden>
          <div
            className="h-full rounded-full bg-on-field transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${Math.round((step / total) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/** One statement, its own card, its intensity buttons inside it. */
function StatementCard({
  label,
  side,
  value,
  onPick,
  oneTap,
}: {
  label: string;
  side: "a" | "b";
  value: string | undefined;
  onPick: (lean: Lean) => void;
  oneTap: boolean;
}) {
  const chosen = CARD_LEVELS[side].some((l) => l.lean === value);
  const levels = (
    <div className="flex gap-2">
      {CARD_LEVELS[side].map((l) => {
        const on = value === l.lean;
        return (
          <button
            key={l.lean}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(l.lean)}
            className={[
              "min-h-11 flex-1 rounded-btn border text-[15px] transition-colors",
              FOCUS,
              on ? "border-blue bg-surface font-semibold text-blue" : "border-muted/50 bg-surface text-navy hover:border-blue/60",
            ].join(" ")}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );

  if (oneTap) {
    // The card is the button: one tap records « Plutôt » on this side (or keeps
    // the level already chosen here). The chosen card then offers the two levels.
    const plutot = CARD_LEVELS[side].find((l) => l.lean.startsWith("plutot"))!.lean;
    return (
      <div className={["rounded-card border transition-colors", chosen ? "border-blue bg-blue-soft" : "border-border bg-surface"].join(" ")}>
        <button
          type="button"
          aria-pressed={chosen}
          onClick={() => onPick(chosen ? (value as Lean) : plutot)}
          className={`block min-h-11 w-full rounded-card px-3 py-3 text-left text-base leading-relaxed text-navy hover:bg-blue-soft/60 ${FOCUS}`}
        >
          {label}
        </button>
        {chosen && <div className="px-3 pb-3">{levels}</div>}
      </div>
    );
  }

  return (
    <div className={["rounded-card border p-3 transition-colors", chosen ? "border-blue bg-blue-soft" : "border-border bg-surface"].join(" ")}>
      <p className="mb-2.5 text-base leading-relaxed text-navy">{label}</p>
      {levels}
    </div>
  );
}

function OpenScene({
  scene,
  value,
  onPick,
  oneTap,
}: {
  scene: Scene;
  value: string | undefined;
  onPick: (lean: Lean) => void;
  oneTap: boolean;
}) {
  const ref = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  const [both, neither] = NEUTRAL_LEVELS;
  const neutral = (l: typeof both, align: string) => (
    <button
      type="button"
      aria-pressed={value === l.lean}
      onClick={() => onPick(l.lean)}
      className={[
        "inline-flex min-h-11 items-center rounded-btn px-2 text-sm transition-colors",
        FOCUS,
        align,
        value === l.lean ? "bg-blue-soft font-medium text-blue" : "text-muted hover:text-navy",
      ].join(" ")}
    >
      {l.label}
    </button>
  );
  return (
    <fieldset ref={ref} className="scroll-mt-4 space-y-2 pt-2">
      <legend className="float-none mb-2.5 px-0 font-serif text-[19px] font-semibold leading-snug text-navy">{scene.prompt}</legend>
      <StatementCard label={scene.optionA.label} side="a" value={value} onPick={onPick} oneTap={oneTap} />
      <StatementCard label={scene.optionB.label} side="b" value={value} onPick={onPick} oneTap={oneTap} />
      <div className="flex justify-between">
        {neutral(both, "-ml-2")}
        {neutral(neither, "-mr-2")}
      </div>
    </fieldset>
  );
}

/** An answered scene, folded to one line, with an ink ✓. Tap to change it. */
function CollapsedScene({ scene, value, onOpen }: { scene: Scene; value: string; onOpen: () => void }) {
  const c = collapsedOf(value, scene.optionA.label, scene.optionB.label);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${scene.prompt} Réponse : ${c.statement}${c.level ? `, ${c.level}` : ""}. Modifier`}
      className={`flex min-h-11 w-full items-center gap-2 border-b border-border py-2.5 text-left text-sm text-text hover:text-navy ${FOCUS}`}
    >
      <Check size={15} strokeWidth={2.5} className="shrink-0 text-navy" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{c.statement}</span>
      {c.level && <span className="shrink-0 text-[13px] text-muted">{c.level}</span>}
    </button>
  );
}

/** An upcoming scene: a quiet placeholder (tap opens it). */
function UpcomingScene({ n, onOpen }: { n: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex min-h-11 w-full items-center rounded-card border border-dashed border-border px-3 text-left text-sm text-muted hover:text-navy ${FOCUS}`}
    >
      Question {n}
    </button>
  );
}

function QuickPickBlock({
  qp,
  value,
  onPick,
}: {
  qp: QuickPick;
  value: string | undefined;
  // Single-select: the chosen option id. Multi: comma-joined ids.
  onPick: (value: string) => void;
}) {
  const selectedIds = new Set(qp.multi ? (value ? value.split(",").filter(Boolean) : []) : value ? [value] : []);
  const toggle = (optId: string) => {
    if (!qp.multi) {
      onPick(optId);
      return;
    }
    const next = new Set(selectedIds);
    if (next.has(optId)) next.delete(optId);
    else next.add(optId);
    // config order, so the primary département is the first in config order
    onPick(qp.options.filter((o) => next.has(o.id)).map((o) => o.id).join(","));
  };
  return (
    <fieldset className="space-y-2.5">
      <legend className="float-none mb-1 px-0 font-serif text-[19px] font-semibold leading-snug text-navy">{qp.prompt}</legend>
      {qp.help && <p className="text-sm text-muted">{qp.help}</p>}
      <div className="flex flex-wrap gap-2">
        {qp.options.map((opt) => {
          const on = selectedIds.has(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              aria-pressed={on}
              className={[
                "inline-flex min-h-11 items-center gap-1.5 rounded-btn border px-3.5 text-[15px] transition-colors",
                FOCUS,
                on ? "border-blue bg-blue-soft text-navy" : "border-border bg-surface text-navy hover:border-blue/60",
              ].join(" ")}
            >
              {on && <Check size={14} strokeWidth={2.5} className="text-blue" aria-hidden />}
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const TOTAL_PAGES = QUIZ_PAGES.length;
/** Steps in the progress band: the seed step counts as step 1. */
const TOTAL_STEPS = TOTAL_PAGES + 1;
const FIRST_CHAPTER_SCENES = CATEGORIES[0].scenes.map((s) => s.id);

/** « encore 3 questions » / « encore 1 question » / « toutes les réponses sont données ». */
function remainingLine(n: number): string {
  if (n === 0) return "toutes les réponses sont données";
  return `encore ${n} question${n > 1 ? "s" : ""}`;
}

export function QuizFlow({ initialAnswers }: { initialAnswers?: Answers } = {}) {
  const oneTap = useOneTap();
  const [answers, setAnswers] = useState<Answers>(initialAnswers ?? {});
  const start = startOf(initialAnswers);
  const [phase, setPhase] = useState<"seed" | "pages">(start.phase);
  const [pageIndex, setPageIndex] = useState(start.phase === "pages" ? start.page : 0);
  const page = QUIZ_PAGES[pageIndex];
  // One scene open at a time: the first unanswered one on the page, or none.
  const firstOpen = (a: Answers, i: number) => QUIZ_PAGES[i].sceneIds.find((id) => !a[id]) ?? null;
  const [openId, setOpenId] = useState<string | null>(() => firstOpen(initialAnswers ?? {}, pageIndex));
  // A draft saved on this device, offered until the user continues it, starts over or answers.
  const [draftOffer, setDraftOffer] = useState<Answers | null>(null);
  const initial = useRef(answers);

  useEffect(() => {
    setDraftState({ storage: storageWorks() });
    // localStorage exists only after hydration: reading it here, once, is the point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!initialAnswers) setDraftOffer(loadDraft());
  }, [initialAnswers]);

  // Save every change (not the answers the page opened with: a resumed session is
  // already stored). A failed write turns the quit link into « Quitter ».
  useEffect(() => {
    const n = Object.values(answers).filter(Boolean).length;
    setDraftState({ answered: n });
    if (answers === initial.current) return;
    setDraftOffer(null);
    if (n > 0 && !saveDraft(answers)) setDraftState({ storage: false });
  }, [answers]);

  function resumeDraft(draft: Answers) {
    const s = startOf(draft);
    const i = s.phase === "pages" ? s.page : 0;
    setAnswers(draft);
    setPhase(s.phase);
    setPageIndex(i);
    setOpenId(firstOpen(draft, i));
    setDraftOffer(null);
  }

  function setValue(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function answerScene(id: string, lean: Lean) {
    const next = { ...answers, [id]: lean };
    setAnswers(next);
    // The next unanswered scene opens: after this one first, then any earlier gap.
    const ids = page.sceneIds;
    const after = ids.slice(ids.indexOf(id) + 1).find((x) => !next[x]);
    setOpenId(after ?? ids.find((x) => !next[x]) ?? null);
  }

  function goTo(i: number) {
    setPageIndex(i);
    setOpenId(firstOpen(answers, i));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function enterPages() {
    setPhase("pages");
    goTo(pageIndex);
  }

  const missing = missingOn(answers, page);
  // Unanswered required scenes across the whole quiz (same rule as « Encore N réponses »).
  const remaining = QUIZ_PAGES.reduce((n, p) => n + missingOn(answers, p).length, 0);
  const isLast = pageIndex === TOTAL_PAGES - 1;
  const firstComplete = FIRST_CHAPTER_SCENES.every((id) => answers[id]);

  /** "Encore N réponses": opens the first unanswered question and brings it into view. */
  function showMissing() {
    const id = missing[0];
    if (!id) return;
    if (SCENES_BY_ID[id]) setOpenId(id);
    document.getElementById(`q-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  return (
    <form action={submitQuiz} onSubmit={() => clearDraft()}>
      {/* Every answer rides in this one hidden field (seed picks included). */}
      <input type="hidden" name="answers" value={JSON.stringify(answers)} />

      {phase === "seed" && (
        <>
          <ProgressBand
            title="Vos expériences"
            position={`Étape 1 sur ${TOTAL_STEPS}`}
            detail="facultative"
            step={1}
            total={TOTAL_STEPS}
            heading={false}
          />
          <div className="mx-auto w-full max-w-2xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-8">
            {draftOffer && (
              <div className="space-y-3 rounded-card bg-step p-4">
                <p className="text-sm text-navy">Vous avez un questionnaire en cours sur cet appareil.</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button type="button" onClick={() => resumeDraft(draftOffer)} className={PRIMARY}>
                    Reprendre où vous en étiez
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearDraft();
                      setDraftOffer(null);
                    }}
                    className={`inline-flex min-h-11 items-center text-sm text-blue hover:underline ${FOCUS}`}
                  >
                    Recommencer
                  </button>
                </div>
              </div>
            )}
            <SeedStep
              value={answers[SEED_ANSWER_KEY]}
              onChange={(tokens) => setValue(SEED_ANSWER_KEY, tokens)}
              exclusionsValue={answers[EXCLUDE_ANSWER_KEY]}
              onExclusionsChange={(tokens) => setValue(EXCLUDE_ANSWER_KEY, tokens)}
              onContinue={enterPages}
              onSkip={() => {
                // skip = no seed pick → seed-less, identical to the pre-seed flow.
                setValue(SEED_ANSWER_KEY, "");
                setValue(EXCLUDE_ANSWER_KEY, "");
                enterPages();
              }}
            />
          </div>
        </>
      )}

      {phase === "pages" && (
        <section key={page.index}>
          <ProgressBand
            title={page.chapter.title}
            position={`Page ${page.index + 2} sur ${TOTAL_STEPS}`}
            detail={remainingLine(remaining)}
            step={page.index + 2}
            total={TOTAL_STEPS}
            heading
          />

          <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pt-6 sm:px-6 sm:pt-8">
            {page.firstOfChapter && page.chapter.intro && <p className="text-[15px] text-text">{page.chapter.intro}</p>}

            <div className="space-y-2">
              {page.sceneIds.map((id, i) => {
                const scene = SCENES_BY_ID[id];
                const value = answers[id];
                return (
                  <div key={id} id={`q-${id}`} className="scroll-mt-4">
                    {openId === id ? (
                      <OpenScene scene={scene} value={value} onPick={(lean) => answerScene(id, lean)} oneTap={oneTap} />
                    ) : value ? (
                      <CollapsedScene scene={scene} value={value} onOpen={() => setOpenId(id)} />
                    ) : (
                      <UpcomingScene n={i + 1} onOpen={() => setOpenId(id)} />
                    )}
                  </div>
                );
              })}
            </div>

            {page.quickPickIds.map((id) => (
              <div key={id} id={`q-${id}`} className="scroll-mt-4 pt-2">
                <QuickPickBlock qp={QUICK_PICKS_BY_ID[id]} value={answers[id]} onPick={(v) => setValue(id, v)} />
              </div>
            ))}

            <div className="space-y-2 pt-2">
              {/* Early finish: quiet, once the first chapter is complete (gating kept). */}
              {firstComplete && !isLast && (
                <p className="text-[13px] text-muted">
                  Vous pouvez aussi <SubmitEarly />&nbsp;: ils s&apos;adaptent à ce que vous avez déjà rempli.
                </p>
              )}
              <p className="text-[13px] text-muted">
                Vos réponses sont enregistrées sans nom ni e-mail, pour que le lien vers vos résultats reste valable et
                pour améliorer les pistes proposées.
              </p>
            </div>

            {/* Sticky bar: in the flow (sticky, not fixed), like the seed step's. */}
            <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 sm:-mx-6 sm:px-6">
              <PendingNotice />
              <button
                type="button"
                onClick={() => (pageIndex === 0 ? setPhase("seed") : goTo(pageIndex - 1))}
                className={`inline-flex min-h-11 items-center text-sm text-blue hover:underline ${FOCUS}`}
              >
                Page précédente
              </button>
              {missing.length > 0 ? (
                <button type="button" onClick={showMissing} className={PRIMARY}>
                  Encore {missing.length} réponse{missing.length > 1 ? "s" : ""}
                </button>
              ) : isLast ? (
                <SubmitDirections />
              ) : (
                <button type="button" onClick={() => goTo(pageIndex + 1)} className={PRIMARY}>
                  Page suivante
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </form>
  );
}
