import Image from "next/image";
import Link from "next/link";
import ConfiguratorLoader from "./components/brand/ConfiguratorLoader";
import Reveal from "./components/brand/Reveal";
import AudioDemos from "./components/brand/AudioDemos";
import Hero from "./components/brand/Hero";

const links = [
  { href: "#esperienza", label: "Il pedale" },
  { href: "#circuito", label: "Il circuito" },
  { href: "#demo-audio", label: "Demo audio" },
];

function Header() {
  return (
    <header className="brand-header fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <Link href="#inizio" aria-label="Saturaudio — inizio" className="brand-mark">
          <Image src="/wordmark-transparent.png" width={220} height={46} alt="Saturaudio" />
        </Link>
        <nav className="hidden items-center gap-10 md:flex" aria-label="Navigazione principale">
          {links.map((link) => <a className="nav-link" key={link.href} href={link.href}>{link.label}</a>)}
          <a className="nav-cta" href="#pedale-3d">Esplora <span aria-hidden="true">↗</span></a>
        </nav>
        <details className="mobile-nav relative md:hidden">
          <summary aria-label="Apri la navigazione"><span /><span /></summary>
          <nav aria-label="Navigazione mobile" className="absolute right-0 top-12 grid w-56 gap-1 border border-white/10 bg-[#111315]/95 p-2 shadow-2xl backdrop-blur-xl">
            {[...links, { href: "#pedale-3d", label: "Esplora il pedale" }].map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
          </nav>
        </details>
      </div>
    </header>
  );
}

function Marker({ children, color = "amber" }: { children: React.ReactNode; color?: "amber" | "teal" }) {
  return <p className={`section-marker marker-${color}`}><span />{children}</p>;
}

export default function SaturaudioLanding() {
  return (
    <main id="inizio" className="site-shell min-h-screen overflow-hidden bg-[#050505] text-[#F2F2F2]">
      <Header />

      <Hero />

      <section id="esperienza" className="manifesto-section relative px-5 py-24 sm:px-8 sm:py-32 lg:px-14 lg:py-44" aria-labelledby="manifesto-title">
        <div className="manifesto-grid mx-auto max-w-[1450px]">
          <Reveal className="manifesto-heading">
            <Marker color="teal">Il suono prende forma</Marker>
            <h2 id="manifesto-title" className="manifesto-title mt-7">Non un preset.<br /><span>Una materia viva.</span></h2>
          </Reveal>
          <Reveal delay={120} className="manifesto-copy">
            <p>Il SATURPEDAL parte da un circuito Tone Bender Mk3 e lo porta nel presente con una costruzione essenziale, componenti al germanio e una risposta che cambia con il tocco.</p>
            <a href="#pedale-3d" className="editorial-link mt-7">Scopri ogni dettaglio <span aria-hidden="true">↗</span></a>
          </Reveal>
          <span className="manifesto-number" aria-hidden="true">MK3</span>
        </div>
      </section>

      <div className="experience-intro px-5 pb-10 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1450px] items-end justify-between gap-5 border-b border-white/10 pb-5">
          <div><Marker>02 / Esperienza interattiva</Marker><h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">Avvicinati. Apri. Ascolta con gli occhi.</h2></div>
          <span className="hidden text-[10px] uppercase tracking-[.25em] text-zinc-600 sm:block">Ruota il prodotto per iniziare</span>
        </div>
      </div>
      <ConfiguratorLoader />

      <section id="circuito" className="circuit-story relative overflow-hidden px-5 py-24 sm:px-8 sm:py-32 lg:px-14 lg:py-44" aria-labelledby="circuit-title">
        <div className="circuit-orbit" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1450px] items-center gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <Reveal className="circuit-copy relative z-10">
            <Marker color="teal">03 / Ingegneria</Marker>
            <h2 id="circuit-title" className="story-title mt-7">Tre stadi.<br /><span>Una sola tensione.</span></h2>
            <p className="mt-7 max-w-md text-sm leading-7 text-zinc-400 sm:text-base">
              Transistor al germanio, componenti passivi e una PCB dedicata compongono il cuore del circuito. Ogni elemento è esplorabile nella vista interna.
            </p>
            <a href="#pedale-3d" className="editorial-link mt-8">Entra nel circuito <span aria-hidden="true">↗</span></a>
          </Reveal>
          <Reveal delay={120} className="pcb-stage relative ml-auto w-full max-w-[900px]">
            <div className="pcb-image-wrap relative aspect-[1.42] overflow-hidden">
              <Image src="/pedale/pcb.png" alt="PCB Der Bender Mk3 v.2 con transistor, resistenze e condensatori" fill sizes="(max-width: 1024px) 100vw, 62vw" className="pcb-photo" />
              <div className="pcb-image-edge" aria-hidden="true" />
            </div>
            <span className="photo-caption"><i /> PCB dedicata · Der Bender Mk3 v.2</span>
            <span className="photo-coordinate" aria-hidden="true">51° 30′ / 00° 07′</span>
          </Reveal>
        </div>
        <div className="circuit-footnote mx-auto mt-20 max-w-[1450px]">
          <span>Germanio</span><i /><span>Componenti passivi</span><i /><span>Segnale analogico</span>
        </div>
      </section>

      <AudioDemos />

      <section className="closing-scene relative isolate overflow-hidden px-5 py-28 sm:px-8 sm:py-40 lg:px-14 lg:py-52" aria-labelledby="closing-title">
        <Image src="/pedale/lato-output.png" alt="" fill sizes="100vw" className="closing-texture" aria-hidden="true" />
        <div className="closing-overlay" aria-hidden="true" />
        <Reveal className="relative mx-auto max-w-[1450px]">
          <Marker>Suono fatto materia</Marker>
          <h2 id="closing-title" className="closing-title mt-8">FAI SPAZIO<br /><span>AL RUMORE.</span></h2>
          <div className="mt-10 flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-sm text-sm leading-7 text-zinc-300">Saturaudio. Strumenti analogici artigianali, progettati per lasciare il segno.</p>
            <div className="flex flex-wrap gap-3">
              <a href="#pedale-3d" className="hero-cta">Esplora SATURPEDAL <span aria-hidden="true">↗</span></a>
              <a href="mailto:info@saturaudio.com?subject=SATURPEDAL" className="closing-contact">Contattaci</a>
            </div>
          </div>
        </Reveal>
        <div className="closing-wordmark" aria-hidden="true"><Image src="/wordmark-transparent.png" width={620} height={130} alt="" /></div>
      </section>

      <footer className="site-footer px-5 py-7 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1450px] flex-col gap-4 text-[9px] uppercase tracking-[.22em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} SATURAUDIO</span><a href="#inizio" className="footer-top">Torna all’inizio ↑</a><span>Effetti analogici artigianali</span>
        </div>
      </footer>
    </main>
  );
}
