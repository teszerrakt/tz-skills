import { joined } from "./model/status";
import { faviconColours } from "./theme.css";
import type { Run, Theme } from "./wire";

/** Such as "(2) epic-1 · AFK · Ship" */
export function windowTitle(waiting: number, run: Run | null, isPast: boolean): string {
  const name = joined([run?.id, run?.afk === true && "AFK", isPast && "past run", "Ship"]);
  return waiting > 0 ? `(${waiting}) ${name}` : name;
}

/** A sailboat, with an orange dot while a question waits */
export function setFavicon(isWaiting: boolean): void {
  const { ground, sail, jib, dot, dotEdge } = faviconColours;
  const mark = isWaiting
    ? `<circle cx="25" cy="7" r="5.5" fill="${dot}" stroke="${dotEdge}" stroke-width="1.5"/>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${ground}"/><path d="M15 6v15H7z" fill="${sail}"/><path d="M17 9l7 12h-7z" fill="${jib}"/><path d="M5 23h22l-3.5 4h-15z" fill="${sail}"/>${mark}</svg>`;
  document
    .querySelector("#favicon")
    ?.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(svg)}`);
}

function paintBrowser(): void {
  const ground = getComputedStyle(document.body).backgroundColor;
  document.querySelector("#theme-color")?.setAttribute("content", ground);
}

/** Also kept in the browser, where index.html reads it before the server has answered */
export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  paintBrowser();
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be full or blocked, and an error let through here would stop the whole page
  }
}

/** Keeps a phone's status bar in the page's colour, also before the server has answered */
export function followDevice(): () => void {
  paintBrowser();
  const isDark = matchMedia("(prefers-color-scheme: dark)");
  isDark.addEventListener("change", paintBrowser);
  return () => {
    isDark.removeEventListener("change", paintBrowser);
  };
}
