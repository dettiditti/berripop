"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookHeart, Check, Compass, Gift, Heart, HeartHandshake, ListChecks, Lock, Map, Menu, MessageCircle, Shield, Smartphone, Smile, Sparkles, Sprout, Star, Users, Wind, X } from "lucide-react";
import { PLAN_LIMITS, priceFor } from "@/lib/billing/plans";
import PriceChangeNotice from "@/components/billing/PriceChangeNotice";
import { usePriceClock } from "@/components/billing/usePriceClock";
import { localeLabels, locales, type Locale } from "@/lib/i18n/config";
import { setLocale, useI18n } from "@/lib/i18n/client";
import { landing2 } from "@/lib/landing2";
import { winterLookActive } from "@/lib/advent";
import { circleToday } from "@/lib/domain/rules";
import BerripopMascot from "./berripop/BerripopMascot";
import AppDownload from "./landing/AppDownload";
import DayScroll from "./landing/DayScroll";

/** The daily question shown on the landing page: a real one from the question bank. */
const SAMPLE_QUESTION = "C5.1";

/** The landing copy in the visitor's language (lib/landing2.ts). */
function useLanding() {
  return landing2[useI18n().locale];
}


/*
 * Signed-out landing page. Rendered on the server for signed-out visitors (see
 * app/page.tsx), so the copy is in the HTML. CTAs use the existing Clerk routes
 * (/sign-up, /sign-in) and /pricing. The product previews are drawn from the
 * app's real content (built-in questions, journey titles) with sample answers,
 * and only show features that exist; "coming soon" items carry a visible badge.
 */


/** The landing page's address in each language (see app/page.tsx and middleware.ts). */
const LANDING_PATH: Record<Locale, string> = { hu: "/", en: "/en" };

function LanguageToggle() {
  const { locale, d } = useI18n();

  /** Switches the language and, on the landing page, its address, so a shared or reloaded link keeps it. */
  function choose(l: Locale) {
    setLocale(l);
    const path = window.location.pathname;
    if (path === LANDING_PATH.hu || path === LANDING_PATH.en) {
      window.history.replaceState(window.history.state, "", LANDING_PATH[l] + window.location.search + window.location.hash);
    }
  }

  return (
    <div className="lp-lang" role="radiogroup" aria-label={d.landing.languageLabel}>
      {locales.map(l => (
        <button key={l} type="button" role="radio" aria-checked={locale === l} lang={l} className={locale === l ? "is-active" : ""} onClick={() => choose(l)}>
          {l.toUpperCase()}
          <span className="sr-only"> {localeLabels[l].label}</span>
        </button>
      ))}
    </div>
  );
}

function Header({ links }: { links: { href: string; label: string }[] }) {
  const { d } = useI18n();
  const l = d.landing;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);


  return (
    <header className="lp-header">
      <div className="lp-container lp-header-inner">
        <a className="lp-logo" href="#top" aria-label={l.homeLabel}>
          <BerripopMascot size={36} motion="none" />
          <span>berripop</span>
        </a>
        <nav className="lp-nav" aria-label={l.navLabel}>
          <ul>{links.map(x => <li key={x.href}><a href={x.href}>{x.label}</a></li>)}</ul>
        </nav>
        <div className="lp-header-actions">
          <LanguageToggle />
          <Link className="lp-signin" href="/sign-in">{l.signIn}</Link>
          <Link className="btn lp-btn-sm" href="/sign-up">{l.start}</Link>
          <button type="button" className="lp-menu-btn" aria-expanded={open} aria-controls="lp-mobile-menu" aria-label={open ? l.menuClose : l.menuOpen} onClick={() => setOpen(v => !v)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div id="lp-mobile-menu" className="lp-mobile-menu">
          <ul>{links.map(x => <li key={x.href}><a href={x.href} onClick={() => setOpen(false)}>{x.label}</a></li>)}</ul>
          <div className="lp-mobile-menu-foot">
            <Link className="btn btn--ghost" href="/sign-in">{l.signIn}</Link>
            <LanguageToggle />
          </div>
        </div>
      )}
    </header>
  );
}

function DailyPreview() {
  const { d } = useI18n();
  const p = d.landing.product;
  const q = d.content.questions[SAMPLE_QUESTION];
  return (
    <div className="lp-screen">
      <div className="lp-screen-top">
        <span className="lp-chip lp-chip--sun"><MessageCircle size={14} /> {d.landing.hero.cardTag}</span>
        <span className="lp-screen-meta">{d.landing.hero.cardMeta}</span>
      </div>
      <p className="lp-screen-question">{q.text}</p>
      <p className="lp-screen-prompt">{q.prompts[0]}</p>
      <div className="lp-screen-answer">{p.daily.answer}</div>
      <div className="lp-screen-row">
        <span className="lp-switch" aria-hidden><i /></span>
        <span>{p.daily.share}</span>
        <span className="lp-screen-btn">{p.daily.save}</span>
      </div>
    </div>
  );
}

function BerriPreview() {
  const { d, plural } = useI18n();
  const b = d.berriHome;
  const items = ["snowman", "firtree", "beanie"] as const;
  return (
    <div className="lp-screen lp-screen--berri">
      <div className="lp-berri-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/berri/pose/peckish.webp" alt="" width={720} height={796} />
        <p className="lp-screen-prompt">{b.hunger.peckish}</p>
      </div>
      <div className="lp-berri-bowl"><span className="berri-bowl-dots"><i className="is-on" /><i className="is-on" /><i /></span> {b.bowl.replace("{n}", "2").replace("{total}", "3")}</div>
      <div className="lp-berri-meals">
        {(["question", "checkin", "moment"] as const).map((m, i) => <span key={m} className={i < 2 ? "is-done" : ""}>{i < 2 && <Check size={12} strokeWidth={3} />} {b.meals[m]}</span>)}
      </div>
      <div className="lp-berri-chest">
        <div className="lp-screen-top">
          <strong className="lp-screen-title"><Gift size={15} aria-hidden /> {d.wardrobe.title}</strong>
          <span className="lp-chip lp-chip--sun"><Star size={12} fill="currentColor" aria-hidden /> {plural(d.wardrobe.balance, 12)}</span>
        </div>
        <ul>{items.map(id => <li key={id}>{d.wardrobe.items[id]}</li>)}</ul>
      </div>
    </div>
  );
}

function JournalPreview() {
  const p = useI18n().d.landing.product.journal;
  return (
    <div className="lp-screen">
      <div className="lp-screen-top">
        <strong className="lp-screen-title">{p.date}</strong>
        <span className="lp-screen-meta"><Lock size={12} /> {p.privateNote}</span>
      </div>
      <p className="lp-screen-entry">{p.entry}</p>
      <span className="lp-screen-btn lp-screen-btn--soft"><Sparkles size={14} /> {p.ask}</span>
      <div className="lp-reflection">
        <BerripopMascot size={40} mood="comforting" motion="none" />
        <div><small>{p.reflectionLabel}</small><p>{p.reflection}</p></div>
      </div>
    </div>
  );
}

function Privacy() {
  const p = useI18n().d.landing.privacy;
  return (
    <section className="lp-section" aria-labelledby="lp-privacy-title">
      <div className="lp-container">
        <div className="lp-privacy">
          <div className="lp-privacy-head">
            <span className="lp-eyebrow lp-eyebrow--light"><Lock size={14} aria-hidden /> {p.eyebrow}</span>
            <h2 id="lp-privacy-title">{p.title}</h2>
            <Link className="lp-privacy-link" href="/privacy">{p.link} <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <dl className="lp-privacy-list">
            {p.items.map(x => (
              <div key={x.title}>
                <dt>{x.title}</dt>
                <dd>{x.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** The footer: product links, account, legal pages and the language. */
function Footer({ links }: { links: { href: string; label: string }[] }) {
  const { d } = useI18n();
  const l = d.landing;
  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer-inner">
        <div className="lp-footer-brand">
          <span className="lp-logo"><BerripopMascot size={32} motion="none" /><span>berripop</span></span>
          <p>{l.footer.tagline}</p>
        </div>
        <nav aria-label={l.footer.product}>
          <h3>{l.footer.product}</h3>
          <ul>
            {links.slice(0, 3).map(x => <li key={x.href}><a href={x.href}>{x.label}</a></li>)}
            <li><Link href="/pricing">{l.footer.pricing}</Link></li>
          </ul>
        </nav>
        <nav aria-label={l.footer.account}>
          <h3>{l.footer.account}</h3>
          <ul>
            <li><Link href="/sign-in">{l.signIn}</Link></li>
            <li><Link href="/sign-up">{l.footer.signUp}</Link></li>
          </ul>
        </nav>
        <nav aria-label={l.footer.legal}>
          <h3>{l.footer.legal}</h3>
          <ul>
            <li><Link href="/privacy">{d.account.legal.privacy}</Link></li>
            <li><Link href="/terms">{d.account.legal.terms}</Link></li>
            <li><Link href="/cookies">{d.account.legal.cookies}</Link></li>
            <li><Link href="/contact">{d.account.legal.contact}</Link></li>
          </ul>
        </nav>
        <div className="lp-footer-lang">
          <h3>{l.languageLabel}</h3>
          <LanguageToggle />
        </div>
      </div>
      <div className="lp-container lp-footer-bottom"><small>{l.footer.copyright}</small></div>
    </footer>
  );
}

const FEATURE_ICONS = {
  daily: MessageCircle, journey: Map, habits: ListChecks, calm: Wind, checkin: Smile, journal: BookHeart,
  goals: Sprout, relationship: HeartHandshake, berri: Heart, circle: Users, reminders: Smartphone, privacy: Shield,
} as const;


/**
 * The hero phone: today's Today screen in the app's night look, with three
 * scenes taking turns: Today (Berri and the day's to-dos ticking off), calm
 * breathing, and a relationship result. Picture only.
 */
function PhoneV2() {
  const p = useLanding().phone;
  return (
    <div className="lp-phone lp2-phone" role="img" aria-label={p.label}>
      <div className="lp-phone-screen lp2-phone-screen" aria-hidden>
        <div className="lp-phone-status"><span>9:41</span><i className="lp-phone-island" /><span className="lp-phone-bars"><i /><i /><i /></span></div>
        <div className="lp2-scenes">
          <div className="lp2-scene lp2-scene--today">
            <small className="lp2-ph-eyebrow">{p.today.eyebrow}</small>
            <strong className="lp2-ph-title">{p.today.hello}</strong>
            <div className="lp2-ph-berri">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/berri/pose/joy.webp" alt="" />
              <span className="lp2-ph-bowl"><i className="is-on" /><i className="is-on" /><i /> {p.today.bowl}</span>
            </div>
            <div className="lp2-ph-group">
              <div className="lp2-ph-head"><b>{p.today.group}</b><span>{p.today.count}</span></div>
              {p.today.items.map((x, i) => (
                <div key={x} className={`lp2-ph-row lp2-ph-row--${i}`}><span>{x}</span><i><Check size={10} strokeWidth={4} /></i></div>
              ))}
            </div>
          </div>
          <div className="lp2-scene lp2-scene--calm">
            <small className="lp2-ph-eyebrow">{p.calm.eyebrow}</small>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="lp2-ph-calm" src="/berri/pose/calm.webp" alt="" />
            <strong className="lp2-ph-title">{p.calm.phase}</strong>
            <small className="lp2-ph-muted">{p.calm.left}</small>
            <div className="lp2-ph-chips">{p.calm.sounds.map((s, i) => <span key={s} className={i === 1 ? "is-on" : ""}>{s}</span>)}</div>
          </div>
          <div className="lp2-scene lp2-scene--rel">
            <small className="lp2-ph-eyebrow">{p.rel.eyebrow}</small>
            <strong className="lp2-ph-title">{p.rel.title}</strong>
            <div className="lp2-ph-bars">
              {p.rel.bars.map(b => <div key={b.name}><span>{b.name}</span><i style={{ width: `${b.v}%` }} /></div>)}
            </div>
            <p className="lp2-ph-note">{p.rel.note}</p>
          </div>
        </div>
        <div className="lp2-ph-tabs"><i className="is-on" /><i /><i /><i /><i /></div>
      </div>
    </div>
  );
}

function Hero() {
  const h = useLanding().hero;
  return (
    <section className="lp-hero" aria-labelledby="lp2-hero-title">
      <div className="lp-container lp-hero-inner">
        <div className="lp-hero-copy">
          <span className="lp-eyebrow">{h.eyebrow}</span>
          <h1 id="lp2-hero-title"><span>{h.titleA}</span> <span className="lp-hero-accent">{h.titleB}</span></h1>
          <p className="lp-lead">{h.body}</p>
          <div className="lp-cta-row">
            <Link className="btn btn--lg lp-btn-main" href="/sign-up">{h.cta} <ArrowRight size={18} aria-hidden /></Link>
            <Link className="btn btn--ghost btn--lg" href="/teszt"><HeartHandshake size={18} aria-hidden /> {h.secondary}</Link>
          </div>
          <ul className="lp-trust">{h.trust.map(x => <li key={x}><Check size={16} strokeWidth={3} aria-hidden /> {x}</li>)}</ul>
          <AppDownload />
        </div>
        <div className="lp-hero-stage lp-hero-stage--phone">
          <div className="lp-stage-disc" aria-hidden />
          <PhoneV2 />
        </div>
      </div>
    </section>
  );
}

function CalmMock() {
  const c = useLanding().calm;
  return (
    <div className="lp-screen lp2-calm-mock">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lp2-calm-berri" src="/berri/pose/calm.webp" alt="" />
      <strong className="lp2-calm-phase">{c.phase}</strong>
      <small className="lp-screen-meta">{c.left}</small>
      <div className="lp2-calm-sounds">{c.sounds.map((s, i) => <span key={s} className={i === 0 ? "is-on" : ""}>{s}</span>)}</div>
    </div>
  );
}

function HabitsMock() {
  const c = useLanding().habits;
  return (
    <div className="lp-screen">
      <div className="lp-screen-top"><strong className="lp-screen-title">{c.cardTitle}</strong><span className="lp-chip">{c.progress}</span></div>
      <ul className="lp2-habits">
        {c.list.map(h => (
          <li key={h.title} className={h.done ? "is-done" : ""}><span aria-hidden>{h.icon}</span> <span>{h.title}</span> <i>{h.done && <Check size={14} strokeWidth={3} />}</i></li>
        ))}
      </ul>
    </div>
  );
}

function Day() {
  const c = useLanding().day;
  const mocks = [<HabitsMock key="a" />, <DailyPreview key="b" />, <CalmMock key="c" />, <JournalPreview key="d" />];
  return (
    <section id="day" className="lp-section" aria-labelledby="lp2-day-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <span className="lp-eyebrow">{c.eyebrow}</span>
          <h2 id="lp2-day-title">{c.title}</h2>
          <p>{c.body}</p>
        </div>
      </div>
      <DayScroll
        moments={c.moments}
        mocks={mocks}
        list={(
          <div className="lp-container">
            <ol className="lp2-day">
              {c.moments.map((m, i) => (
                <li key={m.time} className="lp2-day-item">
                  <div className="lp2-day-copy">
                    <span className="lp2-day-time">{m.time}</span>
                    <h3>{m.title}</h3>
                    <p>{m.body}</p>
                  </div>
                  <div className="lp-device" aria-hidden>{mocks[i]}</div>
                </li>
              ))}
            </ol>
          </div>
        )}
      />
    </section>
  );
}

function Features() {
  const c = useLanding().features;
  return (
    <section id="features" className="lp-section" aria-labelledby="lp2-features-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <span className="lp-eyebrow">{c.eyebrow}</span>
          <h2 id="lp2-features-title">{c.title}</h2>
        </div>
        <ul className="lp2-features">
          {c.items.map(f => {
            const Icon = FEATURE_ICONS[f.id as keyof typeof FEATURE_ICONS];
            return (
              <li key={f.id} className="lp2-feature">
                <span className="lp2-feature-icon" aria-hidden><Icon size={22} /></span>
                <h3>{f.title} {"isNew" in f && f.isNew && <span className="lp-badge lp2-badge-new">{c.isNew}</span>}</h3>
                <p>{f.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Spotlight({ id, eyebrow, title, body, note, points, mock, flip }: { id: string; eyebrow: string; title: string; body: string; note?: string; points: string[]; mock: React.ReactNode; flip?: boolean }) {
  return (
    <section id={id} className="lp-section" aria-labelledby={`lp2-${id}-title`}>
      <div className={`lp-container lp2-spot ${flip ? "is-flip" : ""}`}>
        <div className="lp2-spot-copy">
          <span className="lp-eyebrow">{eyebrow}</span>
          <h2 id={`lp2-${id}-title`}>{title}</h2>
          <p>{body}</p>
          {note && <p className="lp2-spot-note">{note}</p>}
          {points.length > 0 && <ul className="lp-checks">{points.map(x => <li key={x}><Check size={18} strokeWidth={3} aria-hidden /> {x}</li>)}</ul>}
        </div>
        <div className="lp-device" aria-hidden>{mock}</div>
      </div>
    </section>
  );
}

function Relationship() {
  const c = useLanding().relationship;
  return (
    <section id="relationship" className="lp-section" aria-labelledby="lp2-rel-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <span className="lp-eyebrow">{c.eyebrow}</span>
          <h2 id="lp2-rel-title">{c.title}</h2>
          <p>{c.body}</p>
        </div>
        <ul className="lp2-rel">
          {c.items.map((x, i) => (
            <li key={x.title}><span className="lp2-rel-num">{i + 1}</span><h3>{x.title}</h3><p>{x.body}</p></li>
          ))}
        </ul>
        <div className="lp2-test">
          <BerripopMascot size={72} mood="curious" motion="none" />
          <div><strong>{c.testTitle}</strong><p>{c.testBody}</p></div>
          <Link className="btn btn--lg lp-btn-main" href="/teszt">{c.testCta} <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </div>
    </section>
  );
}

function Paths() {
  const c = useLanding().paths;
  return (
    <section className="lp-section" aria-labelledby="lp2-paths-title">
      <div className="lp-container">
        <div className="lp-section-head"><span className="lp-eyebrow">{c.eyebrow}</span><h2 id="lp2-paths-title">{c.title}</h2></div>
        <div className="lp-paths">
          {[{ k: "my", icon: <Compass size={20} />, x: c.my }, { k: "our", icon: <Users size={20} />, x: c.our }].map(p => (
            <article key={p.k} className={`lp-pathcard lp-pathcard--${p.k}`}>
              <div className="lp-pathcard-head">
                <BerripopMascot size={64} pair={p.k === "our"} mood={p.k === "our" ? "excited" : "thinking"} motion="none" />
                <div><span className="lp-pathcard-name">{p.x.name}</span><h3>{p.x.title}</h3></div>
              </div>
              <p className="lp-pathcard-body">{p.x.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing({ thoughtEnabled, now }: { thoughtEnabled: boolean; now?: number }) {
  const { money, t, d } = useI18n();
  const c = useLanding().pricing;
  return (
    <section id="pricing" className="lp-section" aria-labelledby="lp2-pricing-title">
      <div className="lp-container">
        <div className="lp-section-head"><span className="lp-eyebrow">{c.eyebrow}</span><h2 id="lp2-pricing-title">{c.title}</h2></div>
        <PriceChangeNotice now={now} link />
        <div className="lp-plans">
          <article className="lp-plan lp-plan--free">
            <h3>{c.freeName}</h3>
            <p className="lp-plan-price">{money(0, "HUF")}</p>
            <p className="lp-plan-note">{c.freeNote}</p>
            <ul className="lp-checks">{c.freePoints.map(x => <li key={x}><Check size={18} strokeWidth={3} aria-hidden /> {x}</li>)}</ul>
            <Link className="btn btn--lg btn--block lp-btn-main" href="/sign-up">{d.landing.start} <ArrowRight size={18} aria-hidden /></Link>
          </article>
          <article className="lp-plan lp-plan--premium">
            <h3>{c.premiumName}</h3>
            <p className="lp-plan-price">{money(priceFor("premium", "month", usePriceClock(now ?? Date.now))!.amount, "HUF")}/hó-tól</p>
            <p className="lp-plan-note">{c.premiumNote}</p>
            <ul className="lp-checks">{[...c.premiumPoints, ...(thoughtEnabled ? [t(d.landing.pricing.premiumThoughtPoint, { n: PLAN_LIMITS.premium.thoughtSessions })] : [])].map(x => <li key={x}><Check size={18} strokeWidth={3} aria-hidden /> {x}</li>)}</ul>
            <Link className="btn btn--ghost btn--lg btn--block" href="/pricing">{d.landing.pricing.compare}</Link>
          </article>
        </div>
      </div>
    </section>
  );
}

/** Signed-out landing page. */
export default function Welcome({ thoughtEnabled = false, now }: { thoughtEnabled?: boolean; /** The server's time (which prices apply); left out where only the browser draws the page. */ now?: number }) {
  const { d, locale } = useI18n();

  // berripop.com/en is English, also for a visitor who chose Hungarian here
  // before (their stored choice would otherwise win right after hydration).
  // Only on arrival: switching to Hungarian later also moves the address.
  useEffect(() => {
    if (window.location.pathname === LANDING_PATH.en) setLocale("en");
  }, []);
  const c = useLanding();
  const l = d.landing;
  // From late November to the end of December the page wears its winter look, like the app.
  const winter = winterLookActive(circleToday());
  const links = [
    { href: "#features", label: c.nav.features },
    { href: "#day", label: c.nav.day },
    { href: "#relationship", label: c.nav.relationship },
    { href: "#pricing", label: c.nav.pricing },
  ];

  // Keep <html lang> and the tab title in the chosen language.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = d.meta.title;
  }, [locale, d]);

  return (
    <div className={`lp lp--dark${winter ? " lp--winter" : ""}`} id="top">
      <a className="lp-skip" href="#main">{l.skip}</a>
      <Header links={links} />
      <main id="main">
        <Hero />
        <Day />
        <Features />
        <Spotlight id="berri" eyebrow={c.berri.eyebrow} title={c.berri.title} body={c.berri.body} note={c.berri.note} points={c.berri.points} mock={<BerriPreview />} />
        <Relationship />
        <Paths />
        <Privacy />
        <Pricing thoughtEnabled={thoughtEnabled} now={now} />
        <section className="lp-section" aria-labelledby="lp2-final-title">
          <div className="lp-container">
            <div className="lp-final">
              <BerripopMascot pair size={92} mood="excited" motion="subtle" />
              <h2 id="lp2-final-title">{c.final.title}</h2>
              <p>{c.final.body}</p>
              <Link className="btn btn--white btn--lg" href="/sign-up">{l.start} <ArrowRight size={18} aria-hidden /></Link>
            </div>
          </div>
        </section>
      </main>
      <Footer links={links} />
    </div>
  );
}
