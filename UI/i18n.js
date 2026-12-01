// The interface language: English by default, French with the flag button under the speaker.
// The English text is the key. lang/fr.js maps each English text to its French one; a text with a
// {name} in it is a template (numbers, names and dates stay as they are). In French, every text of the
// page (and each one added later) is translated in place, so the other modules write plain English.
// English is always the page's own text: going back just puts the original text back.
import { FR } from "./lang/fr.js";

const KEY = "sirona.lang";
const ATTRS = ["title", "placeholder", "aria-label", "alt"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA"]);
const MONTHS = { Jan: "janv.", Feb: "févr.", Mar: "mars", Apr: "avr.", May: "mai", Jun: "juin",
  Jul: "juil.", Aug: "août", Sep: "sept.", Oct: "oct.", Nov: "nov.", Dec: "déc." };
const norm = (s) => s.replace(/\s+/g, " ");

let lang = "en";
try { if (localStorage.getItem(KEY) === "fr") lang = "fr"; } catch { /* no storage: English */ }
const listeners = new Set();

export const getLang = () => lang;
// fn(lang) runs when the language changes (for what the page doesn't hold as text: drawings, formats)
export const onLang = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// --- The dictionary ------------------------------------------------------------------------------
const exact = new Map();
const templates = []; // { re, parts, fr }
for (const [english, french] of Object.entries(FR)) {
  const en = norm(english).trim(), fr = french.trim(); // the page's own spaces around a text stay
  if (!en.includes("{")) { exact.set(en, fr); continue; }
  const names = [];
  const re = en.split(/\{(\w+)\}/).map((part, i) => {
    if (i % 2) { names.push(part); return "(.+?)"; }
    return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("");
  templates.push({ re: new RegExp(`^${re}$`), names, fr, size: en.replace(/\{\w+\}/g, "").length });
}
templates.sort((a, b) => b.size - a.size); // the most specific first

// 1,234.5 → 1 234,5
const frNumbers = (s) => s
  .replace(/\b\d{1,3}(?:,\d{3})+(?!\d)/g, (n) => n.replace(/,/g, " "))
  .replace(/(\d)\.(\d)/g, "$1,$2");
const frMonths = (s) => s.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (_, d, m) => `${d} ${MONTHS[m]}`);
const local = (s) => frMonths(frNumbers(s));

// The French of an English text, or null when it has none
function lookup(en) {
  const key = norm(en);
  const hit = exact.get(key);
  if (hit !== undefined) return hit;
  for (const t of templates) {
    const m = t.re.exec(key);
    if (!m) continue;
    const values = {};
    t.names.forEach((name, i) => { values[name] = lookup(m[i + 1]) ?? m[i + 1]; });
    const out = t.fr.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
    if (out !== key) return out; // a template that changes nothing (all its parts unknown) says nothing
  }
  // Several sentences in one text (built from pieces): each one on its own
  const sentences = key.split(/(?<=[.!?]) (?=[A-Z])/);
  if (sentences.length > 1) {
    const done = sentences.map((s) => lookup(s));
    if (done.every((s) => s !== null)) return done.join(" ");
  }
  return null;
}

// tr("Find route"): the text in the language shown now (for what the page can't translate by itself)
export function tr(en) {
  return lang === "fr" ? local(lookup(en) ?? en) : en;
}

// --- The page ------------------------------------------------------------------------------------
const texts = new WeakMap(); // text node → { en, fr }: what it said, and what this module put there
const attrs = new WeakMap(); // element → { attribute: { en, fr } }

function translateText(node) {
  const rec = texts.get(node);
  const now = node.data;
  if (rec && now === rec.fr) return; // already done
  const [, lead, core, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(now);
  if (!/[A-Za-z0-9]/.test(core)) { texts.delete(node); return; }
  const fr = lead + local(lookup(core) ?? core) + tail;
  if (fr === now) { texts.delete(node); return; }
  texts.set(node, { en: now, fr });
  node.data = fr;
}

function translateAttrs(element) {
  for (const name of ATTRS) {
    const now = element.getAttribute(name);
    if (!now) continue;
    const rec = attrs.get(element)?.[name];
    if (rec && now === rec.fr) continue;
    const fr = local(lookup(now) ?? now);
    if (fr === now) { if (rec) delete attrs.get(element)[name]; continue; }
    attrs.set(element, { ...attrs.get(element), [name]: { en: now, fr } });
    element.setAttribute(name, fr);
  }
}

function restoreText(node) {
  const rec = texts.get(node);
  if (rec && node.data === rec.fr) node.data = rec.en;
  texts.delete(node);
}

function restoreAttrs(element) {
  const recs = attrs.get(element);
  if (!recs) return;
  for (const [name, rec] of Object.entries(recs)) if (element.getAttribute(name) === rec.fr) element.setAttribute(name, rec.en);
  attrs.delete(element);
}

// data-i18n="off" keeps a part of the page as it is (the help texts come in their own language,
// and a version number is not a decimal)
const left = (element) => SKIP.has(element.tagName) || element.dataset?.i18n === "off";
const off = (node) => !!(node.nodeType === 1 ? node : node.parentElement)?.closest('[data-i18n="off"]');

function walk(root, onText, onElement) {
  if (off(root)) return;
  if (root.nodeType === 3) return onText(root);
  if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
  const tree = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && left(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  onElement(root);
  for (let n = tree.nextNode(); n; n = tree.nextNode()) {
    if (n.nodeType === 3) { if (!SKIP.has(n.parentNode?.tagName)) onText(n); }
    else onElement(n);
  }
}
const translateAll = (root) => walk(root, translateText, translateAttrs);
const restoreAll = (root) => walk(root, restoreText, restoreAttrs);

const observer = new MutationObserver((changes) => {
  if (lang !== "fr") return;
  for (const c of changes) {
    if (c.type === "characterData") { if (!off(c.target)) translateText(c.target); }
    else if (c.type === "attributes") { if (!off(c.target)) translateAttrs(c.target); }
    else for (const added of c.addedNodes) translateAll(added);
  }
});

const button = () => document.getElementById("langToggle");
function showButton() {
  const b = button();
  if (!b) return;
  // It shows the flag of the language it switches to
  b.dataset.lang = lang;
  b.setAttribute("aria-label", lang === "fr" ? "English" : "Français");
  b.title = lang === "fr" ? "Switch to English" : "Passer en français";
}

export function setLang(next) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* not kept */ }
  document.documentElement.lang = lang;
  if (lang === "fr") translateAll(document.body); else restoreAll(document.body);
  observer.takeRecords();
  showButton();
  for (const fn of listeners) fn(lang);
}

export function setupLanguage() {
  document.documentElement.lang = lang;
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  if (lang === "fr") { translateAll(document.body); observer.takeRecords(); }
  showButton();
  button()?.addEventListener("click", () => setLang(lang === "fr" ? "en" : "fr"));
  // The flags are drawn, so their hover images load at once
  for (const name of ["flag_en_hover", "flag_fr_hover", "flag_en"]) new Image().src = `textures/${name}.png`;
}
