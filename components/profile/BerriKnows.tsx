"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Heart, Lock, Target, Users } from "lucide-react";
import type { BerriKnowsDTO } from "@/lib/berriKnows";
import { useI18n } from "@/lib/i18n/client";
import { RELATIONSHIP_COPY } from "@/lib/relationship/copy";
import { berriKnowsAction, setBerriMemoryAction } from "@/lib/server/actions";
import BerripopMascot from "../berripop/BerripopMascot";
import InsightsSection from "../journal/InsightsSection";
import { Sheet } from "../Modals";
import type { Tab } from "../BottomNavigation";

/** How many approved things the list holds (the card's count). */
export const knownCount = (k: BerriKnowsDTO) => k.areas.length + k.goals.length + (k.love ? 1 : 0) + (k.attachment ? 1 : 0) + k.notes.length;

/**
 * "Amit Berri rólad tud" on the Profile tab: a card with Berri that opens the
 * whole list. Everything here was given or approved by the member; the one
 * switch decides whether AI reflections may use it.
 */
export default function BerriKnows({ open, onOpenChange, go, notify, relationshipEnabled }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  go: (tab: Tab) => void;
  notify: (m: string) => void;
  relationshipEnabled?: boolean;
}) {
  const { d, plural } = useI18n();
  const b = d.berriKnows;
  const [knows, setKnows] = useState<BerriKnowsDTO | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await berriKnowsAction();
      if (res.ok) { setKnows(res.knows); setFailed(false); } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  // Fresh data each time the list opens (goals or notes may have changed elsewhere).
  useEffect(() => { if (open) void load(); }, [open, load]);

  const n = knows ? knownCount(knows) : 0;

  return (
    <>
      <button type="button" className="card world-link lift berri-knows-card" onClick={() => onOpenChange(true)} aria-haspopup="dialog">
        <BerripopMascot size={48} mood="curious" motion="none" />
        <span>
          <strong>{b.title}</strong>
          <small>{knows ? (n > 0 ? plural(b.cardCount, n) : b.cardEmpty) : failed ? b.loadError : d.common.loading}</small>
        </span>
        <ArrowRight size={18} />
      </button>
      {open && (
        <Sheet title={b.title} kicker={b.kicker} onClose={() => onOpenChange(false)}>
          {knows ? (
            <BerriKnowsList knows={knows} setKnows={setKnows} reload={load} go={tab => { onOpenChange(false); go(tab); }} notify={notify} relationshipEnabled={relationshipEnabled} />
          ) : (
            <p className="muted">{failed ? b.loadError : d.common.loading}</p>
          )}
        </Sheet>
      )}
    </>
  );
}

function BerriKnowsList({ knows, setKnows, reload, go, notify, relationshipEnabled }: {
  knows: BerriKnowsDTO;
  setKnows: (k: BerriKnowsDTO) => void;
  reload: () => Promise<void>;
  go: (tab: Tab) => void;
  notify: (m: string) => void;
  relationshipEnabled?: boolean;
}) {
  const { d, locale } = useI18n();
  const b = d.berriKnows;
  const rc = RELATIONSHIP_COPY[locale];
  const [busy, setBusy] = useState(false);

  async function toggle(on: boolean) {
    setBusy(true);
    try {
      const res = await setBerriMemoryAction(on);
      if (res.ok) { setKnows(res.knows); notify(on ? b.aiOn : b.aiOff); } else notify(d.auth.error);
    } catch {
      notify(d.auth.error);
    }
    setBusy(false);
  }

  return (
    <div className="stack berri-knows">
      <div className="berri-knows-intro">
        <BerripopMascot size={56} mood="happy" motion="none" />
        <p className="muted">{b.intro}</p>
      </div>

      <label className="toggle berri-knows-switch" htmlFor="berri-memory">
        <input id="berri-memory" type="checkbox" role="switch" checked={knows.aiUse} disabled={busy} aria-describedby="berri-memory-hint" onChange={e => void toggle(e.target.checked)} />
        <span className="toggle-track" aria-hidden><i /></span>
        <span>
          <strong>{b.aiSwitch}</strong>
          <small id="berri-memory-hint">{knows.aiUse ? b.aiOnHint : b.aiOffHint}</small>
        </span>
      </label>

      {knows.areas.length > 0 && (
        <section className="berri-knows-group">
          <h3><Target size={16} /> {b.areasTitle}</h3>
          <div className="chip-row">{knows.areas.map(a => <span key={a} className="tag">{d.assessment.options.area[a]}</span>)}</div>
          <small className="muted">{b.areasSource}</small>
        </section>
      )}

      <section className="berri-knows-group">
        <h3><Target size={16} /> {b.goalsTitle}</h3>
        {knows.goals.length ? <ul className="berri-knows-items">{knows.goals.map(g => <li key={g.id}>{g.title}</li>)}</ul> : <p className="muted">{b.goalsEmpty}</p>}
        <button type="button" className="btn btn--text btn--inline" onClick={() => go("goals")}>{b.goalsEdit} <ArrowRight size={14} /></button>
      </section>

      {relationshipEnabled && (
        <section className="berri-knows-group">
          <h3><Heart size={16} /> {b.loveTitle} · {b.attachTitle}</h3>
          {knows.love || knows.attachment ? (
            <ul className="berri-knows-items">
              {knows.love && <li><strong>{knows.love.top.map(l => rc.love.langs[l].name).join(", ")}</strong> <small className="muted">{b.loveSource}</small></li>}
              {knows.attachment && <li><strong>{knows.attachment.main ? rc.attach.patterns[knows.attachment.main].name : b.attachNone}</strong> <small className="muted">{b.attachTitle} · {b.attachSource}</small></li>}
            </ul>
          ) : (
            <p className="muted">{b.testsEmpty}</p>
          )}
          <button type="button" className="btn btn--text btn--inline" onClick={() => go("relationship")}><Users size={14} /> {b.testsEdit} <ArrowRight size={14} /></button>
        </section>
      )}

      <section className="berri-knows-group">
        <InsightsSection insights={knows.notes} onChanged={() => void reload()} notify={notify} />
        <small className="muted"><Lock size={12} /> {b.notesHint}</small>
      </section>
    </div>
  );
}
