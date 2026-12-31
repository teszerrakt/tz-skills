// The two menus of the header, and the arrow keys inside every group of choices.

const OFFSET = 8;
const EDGE = 8;
/** Letters typed closer together than this name one line of the list */
const TYPED_MS = 500;
const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
/** Which keys walk through a group, and whether walking also picks */
const GROUPS = {
  tablist: { item: "tab", keys: ["ArrowLeft", "ArrowRight", "Home", "End"], picks: true },
  radiogroup: {
    item: "radio",
    keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
    picks: true,
  },
  listbox: { item: "option", keys: ["ArrowUp", "ArrowDown", "Home", "End"], picks: false },
};

const FIRST = '[aria-selected="true"], [role="radio"][aria-checked="true"], button, textarea';

function nextIn(items, now, key) {
  if (key === "Home") return items[0];
  if (key === "End") return items.at(-1);
  return items[(items.indexOf(now) + STEP[key] + items.length) % items.length];
}

/** Keeps an open menu beside its button. `close` runs when the user leaves it */
export function keepMenus(app, close) {
  const open = () => app.querySelector("[data-menu]:not([data-ending-style])");
  const isInside = (node) => {
    const menu = open();
    return (
      menu === null ||
      menu.contains(node) ||
      document.getElementById(menu.dataset.menu).contains(node)
    );
  };

  let typed = "";
  let typedAt = 0;
  function walk(event) {
    const { key, target } = event;
    const group = target.closest?.("[role=tablist], [role=radiogroup], [role=listbox]");
    const { item, keys, picks } = GROUPS[group?.getAttribute("role")] ?? { keys: [] };
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (item === "option") {
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        target.click();
        return;
      }
      if (key.length === 1) {
        if (event.timeStamp - typedAt > TYPED_MS) typed = "";
        typed += key.toLowerCase();
        typedAt = event.timeStamp;
        const starts = (one) => one.textContent.trim().toLowerCase().startsWith(typed);
        [...group.querySelectorAll("[role=option]")].find(starts)?.focus();
        return;
      }
    }
    if (!keys.includes(key)) return;
    event.preventDefault();
    const next = nextIn([...group.querySelectorAll(`[role=${item}]`)], target, key);
    next.focus();
    if (picks) next.click();
  }

  document.addEventListener("pointerdown", ({ target }) => {
    if (!isInside(target)) close();
  });
  document.addEventListener("focusin", ({ target }) => {
    if (!isInside(target)) close();
  });
  // A press inside a drawn sample is heard in its frame alone; here only the focus is seen to leave
  addEventListener("blur", () =>
    setTimeout(() => document.activeElement?.nodeName === "IFRAME" && close()),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open() !== null) close();
    else if (
      event.key === "ArrowDown" &&
      event.target.matches?.("[role=combobox][aria-expanded=false]")
    ) {
      event.preventDefault();
      event.target.click();
    } else walk(event);
  });
  // One line of the list is marked at a time, whether the pointer or the keys got there
  app.addEventListener("pointermove", ({ target }) =>
    target.closest("[role=option]:not(:focus)")?.focus(),
  );

  return {
    place() {
      const menu = open();
      if (menu === null) return;
      const isNew = !menu.matches(":popover-open");
      if (isNew) menu.showPopover();
      const button = document.getElementById(menu.dataset.menu).getBoundingClientRect();
      const wanted = menu.dataset.align === "end" ? button.right - menu.offsetWidth : button.left;
      const left = Math.max(
        EDGE,
        Math.min(wanted, document.documentElement.clientWidth - menu.offsetWidth - EDGE),
      );
      Object.assign(menu.style, {
        position: "fixed",
        margin: 0,
        inset: `${button.bottom + OFFSET}px auto auto ${left}px`,
      });
      menu.style.transformOrigin = menu.dataset.align === "end" ? "100% 0" : "0 0";
      if (isNew)
        (
          menu.querySelector(FIRST.split(", ")[0]) ??
          menu.querySelector(FIRST.split(", ")[1]) ??
          menu
        ).focus({ preventScroll: true });
    },
  };
}
