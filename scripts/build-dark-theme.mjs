#!/usr/bin/env node
/*
 * Builds app/theme-dark.css from app/globals.css: the dark theme of the
 * signed-in app (Settings → Megjelenés). Run `npm run theme:dark` after
 * changing colours in globals.css; a test fails while the file is out of date.
 *
 * How: every rule that sets a colour property is repeated under one prefix,
 * `html[data-theme="dark"]:has(<app screen>)`, with its literal colours turned
 * dark. All rules get the same extra specificity, so the cascade between them
 * stays exactly as in the light theme; only the colours change. The landing,
 * pricing and legal pages contain no app screen, so they stay light.
 * Hand-tuned tokens and fixes live in app/theme-dark-overrides.css.
 */
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

/** The wrappers of the app's screens (sign-in, Clerk's white form, stays light): the dark theme applies only where one of these is on the page. */
export const APP_SCREENS = [".app", ".splash", ".settings-page"];
const PREFIX = `html[data-theme="dark"]:has(${APP_SCREENS.join(", ")})`;

/** Marketing and legal rules: never on an app screen, so not repeated. */
const SKIP_SELECTOR = /(^|[\s,>+~(])\.(lp|legal|landing|pricing|welcome)[-_a-z0-9]*/i;

/**
 * Artwork and colourful moments that look the same day and night: Berri's
 * intro and welcome, the purple celebrations, the advent house, Berri's world,
 * the white buttons on them. Their rules are repeated with the light colours
 * unchanged (to keep the cascade); theme-dark-overrides.css gives them the light tokens.
 */
export const LIGHT_ISLANDS = [".berri-stage", ".streak-welcome", ".celebrate", ".celebration", ".btn--white", ".berri-video", ".berri-bowl", ".splash-berri", ".world-scene", ".mood-sticker", ".advent-door", ".advent-facade", ".advent-roof", ".advent-berri", ".advent-bow", ".advent-window", ".advent-sparkle"];
const KEEP_SELECTOR = new RegExp(`(${LIGHT_ISLANDS.map(c => c.replace(".", "\\.")).join("|")})(?![-_a-z0-9])|\\.(celebrate|celebration|streak-welcome|world-scene)-[a-z]`);

const TEXT = new Set(["color", "caret-color", "-webkit-text-fill-color", "text-decoration-color", "column-rule-color"]);
const SHADOW = new Set(["box-shadow", "text-shadow", "filter", "-webkit-filter"]);
const LINE = /^(border|outline)/;
const SURFACE = new Set(["background", "background-color", "background-image", "fill", "stroke", "accent-color"]);

const isColorProp = p => TEXT.has(p) || SHADOW.has(p) || LINE.test(p) || SURFACE.has(p);

const COLOR_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\([^)]*\)|\b(?:white|black)\b/g;
const hasLiteral = v => { COLOR_RE.lastIndex = 0; return COLOR_RE.test(v); };

/* ---------- colour maths (OKLCH) ---------- */

function parse(s) {
  if (s === "white") return [255, 255, 255, 1];
  if (s === "black") return [0, 0, 0, 1];
  if (s[0] === "#") {
    let h = s.slice(1);
    if (h.length <= 4) h = [...h].map(c => c + c).join("");
    const n = i => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const parts = s.slice(s.indexOf("(") + 1, -1).split(/[\s,/]+/).filter(Boolean);
  const v = parts.map((p, i) => (p.endsWith("%") ? (i < 3 ? (parseFloat(p) * 255) / 100 : parseFloat(p) / 100) : parseFloat(p)));
  return [v[0], v[1], v[2], v[3] ?? 1];
}

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const unlin = c => { const v = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, v)) * 255); };

function toOklch([r, g, b]) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, Bb), Math.atan2(Bb, A)];
}

function fromOklch(L, C, h) {
  const A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    unlin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const hex = n => n.toString(16).padStart(2, "0");
function format([r, g, b], a) {
  if (a >= 1) return `#${hex(r)}${hex(g)}${hex(b)}`;
  return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
}

/** The hue of Berripop's ink (plum): neutral creams and whites turn into this at night. */
const PLUM = (300 * Math.PI) / 180;

/** Whites, greys and the warm creams: no colour of their own worth keeping. */
const neutral = (C, h) => { const deg = ((h * 180) / Math.PI + 360) % 360; return C < 0.015 || (deg > 50 && deg < 105 && C < 0.045); };

/** The night version of one colour, by what it paints. */
export function darkColor(literal, role) {
  const rgba = parse(literal);
  const a = rgba[3];
  const [L, C, h] = toOklch(rgba);
  if (role === "shadow") {
    // Light glows become faint; coloured and dark shadows become deeper black.
    if (L > 0.8) return format([255, 255, 255], Math.min(a, 1) * 0.1);
    return format([0, 0, 0], Math.min(0.6, Math.max(a * 2.5, 0.18)));
  }
  if (role === "text") {
    if (L >= 0.72) return format(fromOklch(L, C, h), a); // already light (white on a button)
    // Dark ink becomes light ink; the hue stays, so purple text stays purple.
    const L2 = 0.94 - Math.max(0, L - 0.25) * 0.45;
    return format(fromOklch(Math.min(0.95, L2), Math.min(C, 0.13), h), a);
  }
  if (role === "line") {
    if (L > 0.82) return format(fromOklch(0.34 + (1 - L) * 0.4, neutral(C, h) ? 0.03 : Math.min(C, 0.08), neutral(C, h) ? PLUM : h), a);
    if (L < 0.4) return format(fromOklch(0.75, Math.min(C, 0.08), h), a);
    return format(fromOklch(L, C, h), a);
  }
  // Surfaces: light paper and pale tints become deep night tones (lighter paper stays a touch
  // lighter); the bright brand colours stay; dark surfaces lift a little so they still stand out.
  if (L > 0.84 && C < 0.1) {
    const t = (L - 0.84) / 0.16;
    const [C2, h2] = neutral(C, h) ? [0.025, PLUM] : [Math.min(C * 0.6, 0.05) + 0.01, h];
    return format(fromOklch(0.2 + t * 0.06, C2, h2), a);
  }
  if (L < 0.42) return format(fromOklch(0.3 + L * 0.25, C, h), a);
  return format(fromOklch(L, C, h), a);
}

const roleOf = prop => (TEXT.has(prop) ? "text" : SHADOW.has(prop) ? "shadow" : LINE.test(prop) ? "line" : "surface");

/** Custom properties: their role is guessed from the name. */
function roleOfVar(name) {
  if (/shadow|glow/.test(name)) return "shadow";
  if (/ink|text|muted|fg\b/.test(name)) return "text";
  if (/line|edge|border|ring/.test(name)) return "line";
  return "surface";
}

/**
 * Brand colours used as text read too dark at night: text takes the light
 * `--purple-text` (… `--tone-text`) tokens instead, set in theme-dark-overrides.css.
 */
const BRAND_TEXT = /var\(--(purple|coral|mint|sun|sky|tone)(?:-dark)?(?=[,)\s])/g;

const mapValue = (value, role) => {
  const v = value.replace(COLOR_RE, m => darkColor(m, role));
  return role === "text" ? v.replace(BRAND_TEXT, "var(--$1-text") : v;
};

/* ---------- selectors ---------- */

function prefixSelector(sel) {
  sel = sel.trim();
  if (sel === ":root" || sel === "html") return PREFIX;
  const m = /^html((?:\[[^\]]+\]|:[a-z-]+(?:\([^)]*\))?)*)(?=$|[\s>+~])/.exec(sel);
  if (m) return `html[data-theme="dark"]${m[1]}:has(${APP_SCREENS.join(", ")})${sel.slice(m[0].length)}`;
  if (sel.startsWith(":root")) return PREFIX + sel.slice(5);
  return `${PREFIX} ${sel}`;
}

/* ---------- build ---------- */

export function buildDark(css) {
  const src = postcss.parse(css);
  // Custom properties that ever hold a literal colour: all their declarations are repeated, to keep the cascade.
  const colorVars = new Set();
  src.walkDecls(/^--/, d => { if (hasLiteral(d.value)) colorVars.add(d.prop); });

  const out = postcss.root();
  src.walkRules(rule => {
    if (rule.parent?.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
    const selectors = rule.selectors.filter(s => !SKIP_SELECTOR.test(s));
    const groups = [selectors.filter(s => !KEEP_SELECTOR.test(s)), selectors.filter(s => KEEP_SELECTOR.test(s))];
    groups.forEach((group, keep) => {
      if (!group.length) return;
      const decls = [];
      rule.each(node => {
        if (node.type !== "decl") return;
        const prop = node.prop.toLowerCase();
        if (prop.startsWith("--")) {
          if (colorVars.has(node.prop)) decls.push(node.clone({ value: keep ? node.value : mapValue(node.value, roleOfVar(prop)) }));
        } else if (isColorProp(prop)) {
          decls.push(node.clone({ value: keep ? node.value : mapValue(node.value, roleOf(prop)) }));
        }
      });
      if (!decls.length) return;
      let node = postcss.rule({ selectors: group.map(prefixSelector) });
      decls.forEach(d => node.append(d));
      // Keep the rule inside the same @media / @supports.
      for (let p = rule.parent; p && p.type === "atrule"; p = p.parent) {
        const wrap = postcss.atRule({ name: p.name, params: p.params });
        wrap.append(node);
        node = wrap;
      }
      out.append(node);
    });
  });
  out.walk(n => { n.raws.before = n.type === "decl" ? " " : "\n"; if (n.type !== "decl") n.raws.between = n.type === "rule" ? " " : n.raws.between; n.raws.after = " "; });
  const header = "/* Generated by scripts/build-dark-theme.mjs from app/globals.css. Do not edit: run `npm run theme:dark`. Hand-tuned parts: app/theme-dark-overrides.css. */\n";
  return header + out.toString().trim() + "\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const css = fs.readFileSync(path.join(root, "app/globals.css"), "utf8");
  const dark = buildDark(css);
  fs.writeFileSync(path.join(root, "app/theme-dark.css"), dark);
  console.log(`app/theme-dark.css: ${Math.round(dark.length / 1024)} KB`);
}
