import type { Question, State } from "../wire";

const LETTERS = "ABCDEFG";

/** "A" for the first option, as the card in chat letters them */
export function letter(index: number): string {
  return LETTERS.charAt(index);
}

/** Why the asker would pick what it recommends. An older question has no such reason */
export function whyPick(question: Question): string {
  return question.why === "" ? "" : question.because;
}

function open(state: State): Question[] {
  return state.questions.filter((question) => question.answer === null);
}

/** The open questions only the user can move on */
export function forUser(state: State): Question[] {
  return open(state).filter((question) => question.passed === null);
}

/** The open questions the user passed on to someone else */
export function withOthers(state: State): Question[] {
  return open(state).filter((question) => question.passed !== null);
}

type PieceKind = "plain" | "code" | "bold" | "link";

/** One stretch of a card's text */
export interface Piece {
  kind: PieceKind;
  text: string;
  url: string;
}

const MARKS =
  /`(?<code>[^`]+)`|\*\*(?<bold>[^*]+)\*\*|\[(?<link>[^[\]]+)\]\((?<url>https?:[^)\s]+)\)/gu;

function markedPiece(groups: Partial<Record<string, string>>): Piece {
  const { code, bold, link = "", url = "" } = groups;
  if (code !== undefined) {
    return { kind: "code", text: code, url: "" };
  }
  return bold === undefined
    ? { kind: "link", text: link, url }
    : { kind: "bold", text: bold, url: "" };
}

/** A card's text split at its `code`, **bold** and [link](url) marks */
export function pieces(text: string): Piece[] {
  const found: Piece[] = [];
  let end = 0;
  const plainUpTo = (next: number) => {
    if (next > end) {
      found.push({ kind: "plain", text: text.slice(end, next), url: "" });
    }
  };
  for (const match of text.matchAll(MARKS)) {
    plainUpTo(match.index);
    found.push(markedPiece(match.groups ?? {}));
    end = match.index + match[0].length;
  }
  plainUpTo(text.length);
  return found;
}
