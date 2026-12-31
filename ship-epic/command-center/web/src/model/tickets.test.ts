import { describe, expect, test } from "bun:test";
import type { PullRequest, State } from "../wire";
import { finding, openPr, planned, stateOf } from "./fixture";
import { stepText, stepTones } from "./steps";
import { mergeOrder, tickets } from "./tickets";
import type { Ticket } from "./tickets";

const DONE = { A: { ticket: "A", step: "12/12", stopped: "done" as const } };

function only(state: State): Ticket {
  const [ticket] = tickets(state);
  if (ticket === undefined) {
    throw new Error("the state plans no ticket");
  }
  return ticket;
}

/** What a finished ticket A says about its PR */
function word(pr: PullRequest, rest: Partial<State> = {}): string {
  return only(stateOf([planned("A")], { workers: DONE, prs: { A: pr }, ...rest })).status.word;
}

describe("a finished ticket says what its PR waits for", () => {
  test.each([
    [{}, "ready to merge"],
    [{ ci: "failing", failing: ["test"] }, "CI is failing"],
    [{ ci: "running" }, "CI is running"],
    [{ conflict: true, ci: "failing" }, "conflicts with main"],
    [{ threads: 1 }, "1 review thread open"],
    [{ threads: 2 }, "2 review threads open"],
    [{ rabbit: "limited" }, "waiting on CodeRabbit, rate limited"],
    [{ rabbit: "none" }, "ready, no review bot"],
  ] as const)("%j is %s", (checks, expected) => {
    const pr = openPr({ ...checks, failing: [] });
    expect(word(pr)).toBe(expected);
  });

  test("a draft comes before its checks", () => {
    const draft = { ...openPr({ ci: "failing" }), draft: true };
    expect(word(draft)).toBe("still a draft");
  });

  test("a finding left open needs the user", () => {
    const findings = [finding({ outcome: "held" })];
    expect(word(openPr(), { findings })).toBe("1 open, needs you");
  });

  test("a clean backup review stands in for a rate-limited bot", () => {
    const events = { A: [{ at: "2027-01-01T09:00:00Z", kind: "done", text: "", detail: "" }] };
    const reviews = [
      { ticket: "A", by: "fallback review", verdict: "PASS", at: "2027-01-01T10:00:00Z" },
    ];
    const pr = openPr({ rabbit: "limited" });
    expect(word(pr, { events, reviews })).toBe("ready · backup-reviewed");
  });
});

test("GitHub's merge wins over what the worker last said", () => {
  const prs = { A: { ...openPr(), state: "MERGED" as const } };
  const working = { A: { ticket: "A", step: "3/12" } };
  const state = stateOf([planned("A")], { prs, workers: working });
  expect(only(state).status.word).toBe("merged");
});

test("a ticket waits for the PR it is stacked on", () => {
  const state = stateOf([planned("A"), planned("B", "A")], {
    workers: { B: { ticket: "B", stopped: "done" } },
    prs: { A: openPr(), B: openPr() },
  });
  expect(tickets(state).at(-1)?.status.word).toBe("merge #7 first");
});

test("a worker without a plan still gets a row", () => {
  const all = tickets(stateOf([planned("A")], { workers: { B: { ticket: "B" } } }));
  expect(all.map((ticket) => [ticket.id, ticket.group])).toEqual([
    ["A", 1],
    ["B", 0],
  ]);
});

test("steps are green behind, coloured at the current one and empty ahead", () => {
  const ticket = only(stateOf([planned("A")], { workers: { A: { ticket: "A", step: "2/4" } } }));
  expect(stepTones(ticket)).toEqual(["ok", "run", "none", "none"]);
  expect(stepText(ticket)).toBe("step 2 of 4");
});

test("only a review after the first finish counts as the late one", () => {
  const events = { A: [{ at: "2027-01-01T09:00:00Z", kind: "done", text: "", detail: "" }] };
  const review = { ticket: "A", by: "bugs", verdict: "BLOCK" };
  const early = { ...review, at: "2027-01-01T08:00:00Z" };
  const late = { ...review, at: "2027-01-01T10:00:00Z" };
  const at = (reviews: State["reviews"]) =>
    only(stateOf([planned("A")], { workers: DONE, events, reviews })).review;
  expect(at([early])).toBeUndefined();
  expect(at([late])?.tone).toBe("bad");
});

describe("the merge order", () => {
  test("puts a PR after the one it waits for, whatever the group says", () => {
    const all = tickets(
      stateOf([planned("B", "A", 1), planned("A", "", 2), planned("C", "", 3)], {
        prs: { A: openPr(), B: openPr() },
      }),
    );
    const { next, withoutPr } = mergeOrder(all);
    expect(next.map((ticket) => ticket.id)).toEqual(["A", "B"]);
    expect(withoutPr.map((ticket) => ticket.id)).toEqual(["C"]);
  });

  test("ends when two tickets wait for each other", () => {
    const prs = { A: openPr(), B: openPr() };
    const all = tickets(stateOf([planned("A", "B"), planned("B", "A")], { prs }));
    expect(mergeOrder(all).next).toHaveLength(2);
  });
});
