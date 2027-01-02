"use client";

import { Home, Lightbulb, Map, NotebookPen, Sparkles, Sprout, User, Users, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { PARENT_TAB, type Tab } from "@/lib/menu";
import BerripopMascot from "./berripop/BerripopMascot";

export { TABS, type Tab } from "@/lib/menu";

/** Five places on phones; wide screens also list the ones that open from inside them (desktopOnly). */
const items: { id: Tab; icon: LucideIcon; tone: string; desktopOnly?: boolean }[] = [
  { id: "home", icon: Home, tone: "purple" },
  { id: "world", icon: Sparkles, tone: "purple", desktopOnly: true },
  { id: "journey", icon: Map, tone: "mint" },
  { id: "goals", icon: Sprout, tone: "mint", desktopOnly: true },
  { id: "journal", icon: NotebookPen, tone: "coral" },
  { id: "self", icon: Lightbulb, tone: "sky" },
  { id: "circle", icon: Users, tone: "coral" },
  { id: "profile", icon: User, tone: "sun", desktopOnly: true },
];

type Props = { active: Tab; onChange: (tab: Tab) => void; dots?: Partial<Record<Tab, boolean>> };

/** Bottom bar on phones; the same nav becomes a compact sidebar on wide screens. */
export default function BottomNavigation({ active, onChange, dots = {} }: Props) {
  const { d } = useI18n();
  const listed = items.some(i => i.id === active);
  return (
    <nav className="app-nav" aria-label={d.navigation.label}>
      <div className="app-nav-brand">
        <BerripopMascot size={40} motion="none" />
        <span>berripop</span>
      </div>
      <ul>
        {items.map(({ id, icon: Icon, tone, desktopOnly }) => {
          const label = d.navigation[id];
          // A screen with its own line in the sidebar lights that up there, and its place on phones.
          const parent = PARENT_TAB[active] === id;
          const mark = active === id || (parent && !listed) ? "is-active" : parent ? "is-parent" : "";
          return (
          <li key={id} className={desktopOnly ? "desktop-only" : undefined}>
            <button
              type="button"
              className={`app-nav-item tone-${tone} ${mark}`}
              aria-current={active === id ? "page" : parent ? "true" : undefined}
              aria-label={label}
              onClick={() => onChange(id)}
            >
              <span className="app-nav-icon">
                <Icon size={22} strokeWidth={2.4} />
                {dots[id] && <i className="app-nav-dot" aria-label={d.navigation.newActivity} />}
              </span>
              <span className="app-nav-label">{label}</span>
            </button>
          </li>
          );
        })}
      </ul>
    </nav>
  );
}
