import type { Content, GameState } from "../engine";
import { own, quizScore } from "../engine";

export interface QuestionRow {
  id: string;
  text: string;
  before: string | null;
  after: string | null;
  correct: string;
  beforeOk: boolean;
  afterOk: boolean;
  cardId: string | undefined;
}

export interface ErrorGroup {
  id: string;
  label: string;
  count: number;
  cardId: string | null;
  cardTitle: string | null;
}

/** Righe della tabella pre/post, una per domanda. */
export function buildQuestionRows(content: Content, quiz: GameState["quiz"]): QuestionRow[] {
  return content.quiz.questions.map((q, i) => {
    const pre = quiz.pre?.[i];
    const post = quiz.post?.[i];
    return {
      id: q.id,
      text: q.text,
      before: pre === undefined ? null : (q.options[pre] ?? null),
      after: post === undefined ? null : (q.options[post] ?? null),
      correct: q.options[q.correct] ?? "",
      beforeOk: pre === q.correct,
      afterOk: post === q.correct,
      cardId: q.cardId,
    };
  });
}

/** Errori raggruppati per id (con conteggio), nell'ordine della prima occorrenza. */
export function groupErrors(content: Content, errors: GameState["errors"]): ErrorGroup[] {
  const groups = new Map<string, ErrorGroup>();
  for (const e of errors) {
    const existing = groups.get(e.id);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const card = e.cardId ? own(content.cards, e.cardId) : undefined;
    groups.set(e.id, {
      id: e.id,
      label: e.label,
      count: 1,
      cardId: e.cardId,
      cardTitle: card?.title ?? null,
    });
  }
  return [...groups.values()];
}

/** Dati esportati nel JSON dei risultati: nessun dato personale. */
export function buildExport(state: GameState, content: Content, now: Date) {
  return {
    exportedAt: now.toISOString(),
    game: "Maggiorenne!",
    quiz: {
      questions: content.quiz.questions.map((q, i) => ({
        id: q.id,
        correct: q.correct,
        pre: state.quiz.pre?.[i] ?? null,
        post: state.quiz.post?.[i] ?? null,
      })),
      preScore: quizScore(content, state.quiz.pre),
      postScore: quizScore(content, state.quiz.post),
      total: content.quiz.questions.length,
    },
    errors: state.errors.map((e) => ({ id: e.id, label: e.label, cardId: e.cardId, day: e.day })),
    daysTaken: state.clock.day,
    moneyLeft: state.money,
    unlockedCards: [...state.unlockedCards],
    totalCards: Object.keys(content.cards).length,
  };
}
