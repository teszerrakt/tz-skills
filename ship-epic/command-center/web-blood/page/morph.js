// Turns what is on screen into what Blood wrote, and leaves every element that stays in place:
// it keeps its focus, its scroll, its typed text and its running animation.

const keyOf = (node) =>
  (node.nodeType === Node.ELEMENT_NODE ? (node.dataset.key ?? node.id) : "") || "";
const isSame = (a, b) =>
  a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
/** Line breaks and indents between Blood's tags lay out its source, not the page */
const isLayout = (node) => node.nodeType === Node.TEXT_NODE && /^\s*\n\s*$/u.test(node.data);
const LEAVES_MS = 140;

function parse(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const walk = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const layout = [];
  while (walk.nextNode()) {
    if (
      isLayout(walk.currentNode) &&
      walk.currentNode.parentElement?.closest("pre, textarea") == null
    ) {
      layout.push(walk.currentNode);
    }
  }
  for (const node of layout) node.remove();
  return template.content;
}

function morphAttributes(from, to) {
  for (const { name } of [...from.attributes]) {
    // The host measures a frame's height, places a menu and lets a panel take the focus, so those are not Blood's
    const isHosts = name === "style" || name === "height" || (name === "tabindex" && from.matches('[role="tabpanel"]'));
    if (!to.hasAttribute(name) && !isHosts) from.removeAttribute(name);
  }
  for (const { name, value } of to.attributes) {
    if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  }
}

function leave(node) {
  if (node.nodeType !== Node.ELEMENT_NODE || !node.matches("[data-menu]")) {
    node.remove();
    return;
  }
  if (node.contains(document.activeElement)) {
    const button = document.getElementById(node.dataset.menu);
    button?.focus();
    // A press on empty ground takes the focus off again once this is done
    setTimeout(() => document.activeElement === document.body && button?.focus());
  }
  node.dataset.endingStyle = "";
  node.inert = true;
  setTimeout(() => node.remove(), LEAVES_MS);
}

/** A box that comes back with a draft in it goes on after the last word */
function cursorsToEnd(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  for (const box of node.matches("textarea") ? [node] : node.querySelectorAll("textarea")) {
    box.setSelectionRange(box.value.length, box.value.length);
  }
}

function morphChildren(from, to) {
  // What went away goes first: the ones after it then stay in place, and moving one would take its focus
  const kept = new Set([...to.childNodes].map(keyOf));
  for (const old of [...from.childNodes]) {
    if (keyOf(old) !== "" && !kept.has(keyOf(old)) && old.dataset.endingStyle === undefined) leave(old);
  }
  let at = from.firstChild;
  const skip = () => {
    while (at?.dataset?.endingStyle !== undefined) at = at.nextSibling;
  };
  for (const next of [...to.childNodes]) {
    skip();
    let match = at;
    while (match !== null && !(isSame(match, next) && match.dataset?.endingStyle === undefined))
      match = match.nextSibling;
    // An element with no name of its own only matches the one in its place, or a list would shuffle
    if (match !== at && match !== null && keyOf(next) === "") match = null;
    if (match === null) {
      from.insertBefore(next, at);
      cursorsToEnd(next);
      continue;
    }
    if (match === at) at = at.nextSibling;
    else from.insertBefore(match, at);
    morphNode(match, next);
  }
  while (at !== null) {
    const gone = at;
    at = at.nextSibling;
    if (gone.dataset?.endingStyle === undefined) leave(gone);
  }
}

function morphNode(from, to) {
  if (from.nodeType !== Node.ELEMENT_NODE) {
    if (from.data !== to.data) from.data = to.data;
    return;
  }
  morphAttributes(from, to);
  if (from.nodeName === "TEXTAREA") {
    if (from.value !== to.value) from.value = to.value;
    return;
  }
  morphChildren(from, to);
}

export function morph(root, html) {
  morphChildren(root, parse(html));
}
