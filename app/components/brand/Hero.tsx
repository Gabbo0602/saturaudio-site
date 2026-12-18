import Reveal from "./Reveal";

/*
 * Hero SATURAUDIO: il marchio, non un singolo pedale. Il suono reso visibile.
 * Un oscilloscopio in cui un'onda pulita entra nel circuito e ne esce saturata,
 * squadrata come un fuzz al germanio. Tutto in SVG + CSS, nessuna dipendenza.
 */

const VIEW_W = 1600;
const VIEW_H = 520;
const POINTS = 180;
const FRAMES = 10;
const CYCLES = 5.5;

/** Spinta del fuzz lungo l'asse: pulito a sinistra, saturazione piena a destra. */
function drive(x: number) {
  const t = Math.min(Math.max((x - 0.22) / 0.5, 0), 1);
  const eased = t * t * (3 - 2 * t);
  return 1 + eased * 13;
}

function wavePath(phase: number, amplitude: number, saturated: boolean) {
  let d = "";
  for (let i = 0; i <= POINTS; i += 1) {
    const x = i / POINTS;
    const s = Math.sin(x * CYCLES * Math.PI * 2 + phase);
    const k = saturated ? drive(x) : 1;
    // soft clipping asimmetrico, come i transistor al germanio
    const shaped = saturated ? Math.tanh(k * s + 0.18 * (k - 1) * 0.05) / Math.tanh(k) : s;
    const envelope = 0.55 + 0.45 * Math.min(x / 0.12, 1);
    const y = VIEW_H / 2 - shaped * amplitude * envelope;
    d += `${i === 0 ? "M" : "L"}${(x * VIEW_W).toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

function frames(amplitude: number, saturated: boolean) {
  const list: string[] = [];
  for (let f = 0; f <= FRAMES; f += 1) list.push(wavePath((-f / FRAMES) * Math.PI * 2, amplitude, saturated));
  return list;
}

const FUZZ = frames(150, true);
const CLEAN = frames(150, false);

const SPECS = [
  ["Circuiti", "Analogici"],
  ["Assemblaggio", "A mano"],
  ["Produzione", "Piccoli lotti"],
  ["Carattere", "Saturazione · Texture"],
] as const;

function Oscilloscope() {
  return (
    <div className="hero-scope" aria-hidden="true">
      <svg className="hero-scope-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="hero-trace" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#28c5be" stopOpacity="0" />
            <stop offset="0.16" stopColor="#28c5be" stopOpacity="0.85" />
            <stop offset="0.42" stopColor="#c9c9c9" stopOpacity="0.9" />
            <stop offset="0.62" stopColor="#e87526" />
            <stop offset="0.94" stopColor="#ff9a4a" />
            <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
          </linearGradient>
          <filter id="hero-glow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>

        <g className="hero-scope-motion">
          <path d={CLEAN[0]} className="hero-ghost">
            <animate attributeName="d" dur="2.6s" repeatCount="indefinite" values={CLEAN.join(";")} />
          </path>
          <path d={FUZZ[0]} className="hero-trace-glow" stroke="url(#hero-trace)" filter="url(#hero-glow)">
            <animate attributeName="d" dur="2.6s" repeatCount="indefinite" values={FUZZ.join(";")} />
          </path>
          <path d={FUZZ[0]} className="hero-trace" stroke="url(#hero-trace)">
            <animate attributeName="d" dur="2.6s" repeatCount="indefinite" values={FUZZ.join(";")} />
          </path>
        </g>
      </svg>
      <span className="hero-scope-label hero-scope-in">IN · pulito</span>
      <span className="hero-scope-label hero-scope-out">OUT · saturato</span>
      <span className="hero-scope-sweep" />
    </div>
  );
}

function Marker({ children }: { children: React.ReactNode }) {
  return <p className="section-marker marker-amber"><span />{children}</p>;
}

export default function Hero() {
  return (
    <section className="film-hero hero-v2 relative isolate overflow-hidden" aria-labelledby="hero-title">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-glow-amber" aria-hidden="true" />
      <div className="hero-glow-teal" aria-hidden="true" />
      <div className="hero-grain" aria-hidden="true" />

      <div className="hero-v2-inner relative z-10 mx-auto flex max-w-[1600px] flex-col justify-between px-5 pb-12 pt-28 sm:px-8 lg:px-14 lg:pb-14">
        <Reveal className="hero-v2-top">
          <Marker>Effetti analogici boutique</Marker>
          <span className="hero-v2-status"><i /> Laboratorio · costruiti a mano</span>
        </Reveal>

        <div className="hero-v2-main">
          <Reveal className="hero-v2-title-wrap">
            <h1 id="hero-title" className="hero-v2-title">
              <span className="hero-v2-line">SATUR</span>
              <span className="hero-v2-line hero-v2-line-2">AUDIO</span>
            </h1>
          </Reveal>

          <Reveal delay={160} className="hero-v2-side">
            <dl className="hero-specs">
              {SPECS.map(([label, value], index) => (
                <div key={label}>
                  <dt><span>0{index + 1}</span>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Oscilloscope />

        <Reveal delay={260} className="hero-v2-bottom">
          <p className="hero-v2-copy">
            Effetti per chitarra costruiti a mano, in piccoli lotti.<br className="hidden sm:block" /> Circuiti analogici scelti per il segno che lasciano nel suono.
          </p>
          <div className="hero-v2-actions">
            <a href="#pedale-3d" className="hero-cta">Scopri il primo pedale <span aria-hidden="true">↓</span></a>
            <a href="#demo-audio" className="hero-cta-ghost">Ascolta le demo</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
