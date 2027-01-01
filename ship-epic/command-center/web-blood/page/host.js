// The browser's side of the page. Blood decides what is on screen and writes its HTML;
// this file passes on what happens, puts the HTML in place, and does what Blood asks for in return.
import { morph } from "./morph.js";
import { keepMenus } from "./menus.js";

const MS_PER_MINUTE = 60_000;
const DAY = 86_400_000;
const YEARS_BACK = 3;
const DAYS_AHEAD = 365;

const app = document.querySelector("#app");
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const { instance } = await WebAssembly.instantiate(
  await (await fetch("/page.wasm")).arrayBuffer(),
  {},
);
const blood = instance.exports;
const page = blood.open_page();

/** Copies texts into Blood's memory for one call */
function lend(texts, call) {
  const lent = texts.map((text) => {
    const bytes = encoder.encode(text);
    return { bytes, at: blood.blood_alloc(bytes.length, 16) >>> 0 };
  });
  for (const { bytes, at } of lent)
    new Uint8Array(blood.memory.buffer, at, bytes.length).set(bytes);
  try {
    return call(...lent.flatMap(({ bytes, at }) => [at, bytes.length]));
  } finally {
    for (const { bytes, at } of lent) blood.blood_free(at, bytes.length);
  }
}

function written(length) {
  const at = blood.blood_alloc(length, 16) >>> 0;
  try {
    return decoder.decode(
      new Uint8Array(blood.memory.buffer, at, blood.read_page(page, at, length)),
    );
  } finally {
    blood.blood_free(at, length);
  }
}

/** Tells Blood what happened without drawing yet */
const note = (event) => lend([JSON.stringify(event)], (...at) => blood.tell_page(page, ...at));
const give = (what, id, json) =>
  lend([`${what}\n${id}`, json], (...at) => blood.give_page(page, ...at));

function tell(event) {
  note(event);
  draw();
}

function draw() {
  morph(app, written(blood.draw_page(page)));
  settle();
  for (const effect of JSON.parse(written(blood.list_effects(page)))) DO[effect.do]?.(effect);
}

/** What only the browser can measure */
function settle() {
  const picked = app.querySelector('[role="tab"][aria-selected="true"]');
  const slider = app.querySelector(".tab-slider");
  if (picked !== null && slider !== null) {
    slider.style.setProperty("--picked-left", `${picked.offsetLeft}px`);
    slider.style.setProperty("--picked-top", `${picked.offsetTop}px`);
    slider.style.setProperty("--picked-width", `${picked.offsetWidth}px`);
    slider.style.setProperty("--picked-height", `${picked.offsetHeight}px`);
  }
  // A panel with nothing to press takes the focus itself, so the keyboard can scroll it
  const panel = app.querySelector('[role="tabpanel"]');
  if (panel?.querySelector("button, a, textarea") === null) panel.tabIndex = 0;
  else panel?.removeAttribute("tabindex");
  menus.place();
}

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

async function read({ path, text, id = "" }) {
  try {
    const response = await fetch(path);
    if (!response.ok || !give(text, id, await response.text())) throw new Error(path);
    draw();
  } catch {
    tell({ kind: "unread", value: text, id });
  }
}

async function post({ path, body, token }) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const reason = response.ok ? "" : ((await response.json()).error ?? "the server refused it");
    tell({ kind: "posted", token, ok: response.ok, value: String(reason) });
  } catch {
    tell({ kind: "posted", token, ok: false, value: "the command center is not running" });
  }
}

function paintBrowser() {
  document.querySelector("#theme-color").content = getComputedStyle(document.body).backgroundColor;
}

/** What Blood can ask for */
const DO = {
  get: read,
  post,
  address: followAddress,
  top() {
    app.querySelector("main")?.scrollTo(0, 0);
    scrollTo(0, 0);
  },
  // After the typeface has come, which moves the lines, and the frame in which a change of tab scrolls to the top
  show: async ({ id }) => {
    await document.fonts.ready;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  },
  glide: ({ id }) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: isStill() ? "auto" : "smooth", block: "start" }),
  focus: ({ id }) => document.getElementById(id)?.focus({ preventScroll: true }),
  title({ text, icon }) {
    document.title = text;
    document.querySelector("#favicon").href = `data:image/svg+xml,${encodeURIComponent(icon)}`;
  },
  theme({ text }) {
    document.documentElement.dataset.theme = text;
    paintBrowser();
    try {
      localStorage.setItem("theme", text);
    } catch {
      // Storage can be full or blocked, and the page works without it
    }
  },
};

function followAddress() {
  tell({ kind: "address", id: decodeURIComponent(location.hash.slice(1)) });
}

/** From when on this machine's clock was how many minutes ahead of UTC, found by halving each day it changed */
function shifts() {
  const ahead = (at) => -new Date(at).getTimezoneOffset();
  const end = Date.now() + DAYS_AHEAD * DAY;
  let at = Date.now() - YEARS_BACK * 365 * DAY;
  const found = [{ from: 0, minutes: ahead(at) }];
  for (; at < end; at += DAY) {
    if (ahead(at) === ahead(at + DAY)) continue;
    let [before, after] = [at, at + DAY];
    while (after - before > MS_PER_MINUTE) {
      const middle = Math.floor((before + after) / 2);
      if (ahead(middle) === ahead(before)) before = middle;
      else after = middle;
    }
    found.push({ from: Math.floor(after / MS_PER_MINUTE) * MS_PER_MINUTE, minutes: ahead(after) });
  }
  return found;
}

const menus = keepMenus(app, () => tell({ kind: "close" }));

app.addEventListener("click", async ({ target }) => {
  const copy = target.closest("[data-copy]");
  if (copy !== null) {
    const isCopied = await navigator.clipboard.writeText(copy.dataset.copy).then(
      () => true,
      () => false,
    );
    tell({ kind: "copied", id: copy.dataset.id, ok: isCopied });
    return;
  }
  const {
    do: kind,
    id = "",
    value = "",
  } = target.closest("[data-do]:not(:disabled)")?.dataset ?? {};
  if (kind !== undefined) tell({ kind, id, value });
});
app.addEventListener("input", ({ target }) => {
  if (target.dataset.draft !== undefined)
    tell({ kind: "draft", id: target.dataset.draft, value: target.value });
});
app.addEventListener("keydown", (event) => {
  const { draft, send } = event.target.dataset;
  if (send !== undefined && event.key === "Enter" && (event.ctrlKey || event.metaKey))
    tell({ kind: send, id: draft });
});
/** A mock is as tall as what it holds. Its load event does not bubble, so it is caught on the way down */
app.addEventListener(
  "load",
  ({ target }) => {
    const main = target.contentDocument?.querySelector("main");
    if (main == null) return;
    new ResizeObserver(() => {
      target.height = Math.ceil(main.getBoundingClientRect().height);
    }).observe(main);
  },
  true,
);

const stacked = matchMedia("(max-width: 900px)");
stacked.addEventListener("change", () => tell({ kind: "stacked", ok: stacked.matches }));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintBrowser);
addEventListener("resize", settle);
addEventListener("hashchange", followAddress);
setInterval(() => tell({ kind: "now", now: Date.now() }), MS_PER_MINUTE);

note({ kind: "clock", now: Date.now(), shifts: shifts() });
note({ kind: "stacked", ok: stacked.matches });
draw();
paintBrowser();
// The tabs are measured by their words, which change width once the typeface has come
void document.fonts.ready.then(settle);

const events = new EventSource("/api/events");
events.addEventListener("open", () => tell({ kind: "connection", ok: true }));
events.addEventListener("error", () => tell({ kind: "connection", ok: false }));
events.addEventListener("message", ({ data }) => {
  if (give("live", "", data)) draw();
  else console.error("Blood could not read the server's state");
});
