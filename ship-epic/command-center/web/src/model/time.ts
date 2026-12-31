const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/** HH:MM on this machine's clock, or nothing for a time that was never recorded */
export function clock(iso: string | undefined): string {
  if (iso === undefined || iso === "") {
    return "";
  }
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** Such as "12 min" or "2 h 5 min" */
export function ago(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / MS_PER_MINUTE));
  if (minutes < 1) {
    return "just now";
  }
  if (minutes < MINUTES_PER_HOUR) {
    return `${minutes} min`;
  }
  return `${Math.floor(minutes / MINUTES_PER_HOUR)} h ${minutes % MINUTES_PER_HOUR} min`;
}

/** Such as "3 Nov" */
export function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
