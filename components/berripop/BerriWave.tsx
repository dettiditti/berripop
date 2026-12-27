/** Berri waving: the picture from the splash and the app icon, for every screen before the app itself. */
const SMALL_SRC = "/berri/berri-wave.webp";
/** The same picture sharp enough to fill a phone's welcome screen (up to 320 px wide at 3x). */
export const WAVE_SRC = "/berri/berri-wave-large.webp";

/** Decorative; `size` is the height in pixels. */
export default function BerriWave({ size, className }: { size: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small transparent picture, already sized
    <img src={SMALL_SRC} alt="" aria-hidden width={Math.round((size * 480) / 536)} height={size} decoding="async" className={className} />
  );
}
