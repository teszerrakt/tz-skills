import { describe, expect, test } from "bun:test";
import { question, stateOf } from "./fixture";
import { forUser, letter, pieces, withOthers } from "./questions";
import { tickets } from "./tickets";

const passed = { to: "designer", at: "2027-01-01T10:00:00Z" };
const answer = { choice: "Yes", note: "" };

test("a question passed on waits with others, an answered one with nobody", () => {
  const questions = [
    question({ id: "mine" }),
    question({ id: "theirs", passed }),
    question({ id: "done", passed, answer }),
  ];
  const state = stateOf([], { questions });
  expect(forUser(state).map(({ id }) => id)).toEqual(["mine"]);
  expect(withOthers(state).map(({ id }) => id)).toEqual(["theirs"]);
});

test("a ticket whose only question was passed on waits for that role, not for you", () => {
  const workers = { A: { ticket: "A", stopped: "question" as const } };
  const word = (questions: ReturnType<typeof question>[]) =>
    tickets(stateOf([], { workers, questions }))[0]?.status.word;
  expect(word([question({ passed })])).toBe("waiting for the designer");
  expect(word([question({ passed }), question({ id: "2" })])).toBe("waiting for you");
});

test("options are lettered from A", () => {
  expect([0, 1, 2].map((index) => letter(index))).toEqual(["A", "B", "C"]);
});

describe("pieces", () => {
  test("splits text at its marks and keeps the rest as it is", () => {
    const found = pieces("Use `a_b` or **not**, see [the note](https://x.test/1).");
    expect(found.map(({ kind, text }) => `${kind}:${text}`)).toEqual([
      "plain:Use ",
      "code:a_b",
      "plain: or ",
      "bold:not",
      "plain:, see ",
      "link:the note",
      "plain:.",
    ]);
  });
  test("only a web address becomes a link", () => {
    expect(pieces("[x](javascript:alert)").map(({ kind }) => kind)).toEqual(["plain"]);
  });
});
