import { prefersReducedMotion } from "./motion";

/** Brings a part of the screen just opened into view once it is there, opening it when it is folded (components/Fold). */
export function openFold(id: string) {
  let tries = 0;
  const find = () => {
    const el = document.getElementById(id);
    if (el) {
      if (el instanceof HTMLDetailsElement) el.open = true;
      el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    } else if (++tries < 20) window.requestAnimationFrame(find);
  };
  window.requestAnimationFrame(find);
}
