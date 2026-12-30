import { poseSrc } from "./BerriVideo";

/**
 * Berri celebrating with a party hat and confetti: a sharp still with a gentle
 * hop (see-through video has jagged edges on iPhone). The same for every
 * growing-up stage. Decorative: the text beside it carries the meaning.
 */
export default function BerriCelebrate({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- transparent still from public/berri/pose
  return <span className={`berri-hop ${className ?? ""}`} aria-hidden><img src={poseSrc("celebrate")} alt="" /></span>;
}
