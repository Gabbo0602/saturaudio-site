"use client";

/* Interfaccia del configuratore 3D: selettore delle modalità, controlli del palco,
   pannello informativo, caricamento, fallback e lightbox. Nessuna logica del modello qui. */

import { useState } from "react";
import {
  INTERIOR_HOTSPOTS,
  PARTS,
  PartId,
  PedalPart,
  TEXT,
  TEXTURES,
  WIRES,
  WIRE_GROUPS,
  WireGroup,
} from "./data";

export type ViewMode = "external" | "open" | "connections";
export type EditionMode = "original" | "viceCity";

export const AMBER = "#D86D1D";
export const AMBER_LIGHT = "#F08A3C";
export const TEAL = "#0F8F95";
export const TEAL_LIGHT = "#2BC4C8";

export function categoryColor(part: PedalPart) {
  return part.category === "external" ? AMBER_LIGHT : TEAL_LIGHT;
}

/* ---------- Stili condivisi (keyframes) ---------- */

export function ConfiguratorStyles() {
  return (
    <style>{`
      @keyframes s3d-fade-up { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes s3d-halo { 0% { transform: scale(0.6); opacity: 0.55; } 100% { transform: scale(2.4); opacity: 0; } }
      @keyframes s3d-spin { to { transform: rotate(360deg); } }
      @keyframes s3d-breathe { 0%, 100% { opacity: 0.55; } 50% { opacity: 0.9; } }
      .s3d-fade-up { animation: s3d-fade-up 320ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      .s3d-halo { animation: s3d-halo 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      .s3d-spin { animation: s3d-spin 1.1s linear infinite; }
      .s3d-breathe { animation: s3d-breathe 4.5s ease-in-out infinite; }
      .s3d-scroll::-webkit-scrollbar { width: 6px; }
      .s3d-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 999px; }
      @media (prefers-reduced-motion: reduce) {
        .s3d-fade-up, .s3d-halo, .s3d-spin, .s3d-breathe { animation: none !important; }
      }
    `}</style>
  );
}

/* ---------- Icone (SVG inline, nessuna dipendenza) ---------- */

type IconProps = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function IconExterior({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path {...stroke} d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path {...stroke} d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
  );
}

export function IconInterior({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path {...stroke} d="M3 10h8v10H3zM13 14h8v6h-8z" />
      <path {...stroke} d="M3 10 7 5h8l-4 5" />
      <circle cx="7" cy="15" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function IconConnections({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle {...stroke} cx="5" cy="6" r="2" />
      <circle {...stroke} cx="19" cy="18" r="2" />
      <path {...stroke} d="M7 6h3a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3h1" />
    </svg>
  );
}

function IconReset({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path {...stroke} d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path {...stroke} d="M4 4v4h4" />
    </svg>
  );
}

function IconRotate({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <ellipse {...stroke} cx="12" cy="12" rx="9" ry="4" />
      <path {...stroke} d="m17 15 3.2-.4-.6 3.1" />
      <path {...stroke} d="M12 5v4" />
    </svg>
  );
}

function IconPause({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path {...stroke} d="M9 6v12M15 6v12" />
    </svg>
  );
}

function IconClose({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path {...stroke} d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Selettore delle modalità ---------- */

const MODES: { id: ViewMode; label: string; Icon: (props: IconProps) => React.ReactElement }[] = [
  { id: "external", label: TEXT.exterior, Icon: IconExterior },
  { id: "open", label: TEXT.open, Icon: IconInterior },
  { id: "connections", label: TEXT.connections, Icon: IconConnections },
];

export function ModeSwitch({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  const index = MODES.findIndex((item) => item.id === mode);
  return (
    <div
      role="group"
      aria-label={TEXT.cameraControls}
      onPointerDown={(event) => event.stopPropagation()}
      className="relative grid grid-cols-3 rounded-full border border-white/[0.09] bg-[#0d0f11]/75 p-1 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-xl"
    >
      <span
        aria-hidden="true"
        className="absolute bottom-1 left-1 top-1 rounded-full border border-white/[0.08] bg-gradient-to-b from-white/[0.09] to-white/[0.02] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ width: "calc((100% - 0.5rem) / 3)", transform: `translateX(${index * 100}%)` }}
      >
        <span className="absolute inset-x-5 -bottom-px h-px bg-gradient-to-r from-transparent via-[#D86D1D] to-transparent" />
        <span className="absolute inset-x-8 -bottom-2 h-3 rounded-full bg-[#D86D1D]/25 blur-md" />
      </span>
      {MODES.map(({ id, label, Icon }) => {
        const selected = id === mode;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(id)}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2BC4C8] sm:px-5 sm:text-[11px] ${selected ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-200"}`}
          >
            <Icon className={`h-4 w-4 shrink-0 transition-colors duration-300 ${selected ? "text-[#F08A3C]" : ""}`} />
            <span className="hidden min-[420px]:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function EditionSwitch({ edition, onChange }: { edition: EditionMode; onChange: (edition: EditionMode) => void }) {
  const special = edition === "viceCity";
  return (
    <button
      type="button"
      aria-pressed={special}
      aria-label={special ? "Torna all’universo Saturaudio originale" : "Attiva la Vice City Special Edition"}
      title={special ? "Torna all’universo originale" : "Entra in Vice City"}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={() => onChange(special ? "original" : "viceCity")}
      className={`group relative flex h-[42px] w-[42px] shrink-0 items-center justify-center gap-0 overflow-hidden rounded-full border px-1 transition-[color,border-color,background-color,box-shadow] duration-500 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#ff66c4] motion-reduce:transition-none min-[440px]:w-auto min-[440px]:justify-start min-[440px]:gap-2 min-[440px]:px-3 sm:px-4 ${special ? "border-[#ef32a5]/60 bg-[#ef32a5]/15 text-[#ffd6ef] shadow-[0_0_26px_-8px_rgba(239,50,165,.65)]" : "border-white/10 bg-[#0d0f11]/85 text-zinc-400 hover:border-[#ef32a5]/45 hover:text-white"}`}
    >
      <span className={`grid h-7 w-7 place-items-center rounded-full text-[10px] font-black tracking-[-.08em] transition-colors ${special ? "bg-gradient-to-br from-[#ffb86e] via-[#f04c9f] to-[#8758ff] text-[#160b21]" : "border border-white/10 bg-white/[0.04] text-[#ff88cb] group-hover:border-[#ef32a5]/40"}`}>VI</span>
      <span className="hidden text-left leading-none min-[440px]:grid">
        <span className="text-[8px] font-bold uppercase tracking-[.16em]">{special ? "VICE CITY" : "SPECIAL"}</span>
        <span className="mt-1 text-[7px] uppercase tracking-[.13em] text-zinc-500">{special ? "Edition attiva" : "Entra nel VI"}</span>
      </span>
      <span aria-hidden="true" className={`ml-0.5 hidden h-1.5 w-1.5 rounded-full transition-colors min-[440px]:block ${special ? "bg-[#ff75c3] shadow-[0_0_12px_#ff54bb]" : "bg-zinc-600 group-hover:bg-[#ff75c3]"}`} />
    </button>
  );
}

/* ---------- Controlli discreti del palco ---------- */

function RoundButton({ label, onClick, children, active = false }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClick}
      className={`grid h-10 w-10 place-items-center rounded-full border backdrop-blur-xl transition-[border-color,color,background-color] duration-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2BC4C8] ${active ? "border-[#0F8F95]/50 bg-[#0F8F95]/10 text-[#2BC4C8]" : "border-white/[0.08] bg-[#0d0f11]/70 text-zinc-400 hover:border-white/20 hover:text-zinc-100"}`}
    >
      {children}
    </button>
  );
}

export function StageControls({ autoRotate, onToggleAutoRotate, onReset }: { autoRotate: boolean; onToggleAutoRotate: () => void; onReset: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <RoundButton label={TEXT.resetView} onClick={onReset}>
        <IconReset className="h-[18px] w-[18px]" />
      </RoundButton>
      <RoundButton label={autoRotate ? TEXT.autoRotateOn : TEXT.autoRotateOff} onClick={onToggleAutoRotate} active={autoRotate}>
        {autoRotate ? <IconPause className="h-[18px] w-[18px]" /> : <IconRotate className="h-[18px] w-[18px]" />}
      </RoundButton>
    </div>
  );
}

/* ---------- Caricamento ---------- */

export function StageLoader({ visible }: { visible: boolean }) {
  return (
    <div
      aria-hidden={!visible}
      className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <span className="relative h-12 w-12">
        <span className="absolute inset-0 rounded-full border border-white/[0.06]" />
        <span className="s3d-spin absolute inset-0 rounded-full border border-transparent border-t-[#D86D1D] border-r-[#0F8F95]/60" />
      </span>
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500">{TEXT.loading}</p>
    </div>
  );
}

/* ---------- Immagine con controllo di errore ---------- */

export function PreviewImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [available, setAvailable] = useState(true);
  if (!available) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} onError={() => setAvailable(false)} className={className} />;
}

/* ---------- Fallback senza WebGL ---------- */

export function WebGLFallback({ onSelect }: { onSelect: (id: PartId) => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-8 text-center">
      <IconExterior className="h-10 w-10 text-[#D86D1D]" />
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-zinc-400">{TEXT.webglFallback}</p>
      <ul className="mt-6 flex max-w-xl flex-wrap justify-center gap-2" aria-label={TEXT.listFallback}>
        {PARTS.map((part) => (
          <li key={part.id}>
            <button
              type="button"
              onClick={() => onSelect(part.id)}
              className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-300 hover:border-white/25 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#2BC4C8]"
            >
              {part.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Lightbox ---------- */

export function Lightbox({ src, caption, onClose }: { src: string; caption: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-5 backdrop-blur-2xl" role="dialog" aria-modal="true" aria-label={caption} onClick={onClose}>
      <button
        type="button"
        aria-label={TEXT.close}
        onClick={onClose}
        className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-[#171A1D]/80 text-zinc-200 transition-colors hover:border-white/40 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#2BC4C8]"
      >
        <IconClose className="h-5 w-5" />
      </button>
      <figure className="s3d-fade-up max-h-full max-w-6xl" onClick={(event) => event.stopPropagation()}>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c0d] shadow-[0_40px_120px_-30px_rgba(0,0,0,1)]">
          <PreviewImage src={src} alt={caption} className="max-h-[80vh] max-w-full object-contain" />
        </div>
        <figcaption className="mt-4 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">{caption}</figcaption>
      </figure>
    </div>
  );
}

/* ---------- Pannello informativo ---------- */

const EXTERNAL_IDS: PartId[] = ["level", "gain", "tone", "led", "footswitch"];
const SOCKET_IDS: PartId[] = ["input", "output", "dc"];
const INSIDE_IDS: PartId[] = INTERIOR_HOTSPOTS.map((item) => item.id);
const BOARD_IDS: PartId[] = PARTS.filter((part) => part.category === "internal").map((part) => part.id);
const part = (id: PartId) => PARTS.find((item) => item.id === id) as PedalPart;

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-zinc-500">{children}</p>;
}

function PartRow({ id, selected, onSelect }: { id: PartId; selected: boolean; onSelect: (id: PartId) => void }) {
  const item = part(id);
  const color = categoryColor(item);
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(id)}
        className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color] duration-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[#2BC4C8] ${selected ? "border-white/[0.12] bg-white/[0.06]" : "border-transparent hover:border-white/[0.06] hover:bg-white/[0.03]"}`}
      >
        <span className="relative grid h-3 w-3 place-items-center">
          {selected && <span className="absolute inset-0 rounded-full blur-[5px]" style={{ backgroundColor: color }} />}
          <span className="relative h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }} />
        </span>
        <span className={`flex-1 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${selected ? "text-zinc-50" : "text-zinc-300 group-hover:text-zinc-100"}`}>{item.label}</span>
        <span className="truncate text-[10px] text-zinc-500">{item.spec}</span>
      </button>
    </li>
  );
}

function PartGroup({ title, ids, selectedId, onSelect }: { title: string; ids: PartId[]; selectedId: PartId | null; onSelect: (id: PartId) => void }) {
  return (
    <div>
      <SectionTitle>{title}</SectionTitle>
      <ul className="-mx-1 grid gap-0.5">
        {ids.map((id) => (
          <PartRow key={id} id={id} selected={selectedId === id} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  );
}

function Thumbnail({ src, caption, onOpen }: { src: string; caption: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group block overflow-hidden rounded-2xl border border-white/[0.07] bg-black/40 text-left transition-colors hover:border-white/[0.16] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#2BC4C8]"
    >
      <span className="block overflow-hidden">
        <PreviewImage src={src} alt={caption} className="h-24 w-full object-cover opacity-75 transition-[opacity,transform] duration-500 group-hover:scale-[1.03] group-hover:opacity-100" />
      </span>
      <span className="block px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">{caption}</span>
    </button>
  );
}

export function InfoPanel({
  selected,
  mode,
  active,
  onSelect,
  activeWireGroup,
  onWireGroup,
  onOpenLightbox,
}: {
  selected: PedalPart | null;
  mode: ViewMode;
  active: boolean;
  onSelect: (id: PartId) => void;
  activeWireGroup: WireGroup | null;
  onWireGroup: (group: WireGroup | null) => void;
  onOpenLightbox: (src: string, caption: string) => void;
}) {
  const intro =
    mode === "external"
      ? { title: TEXT.modeExteriorTitle, text: TEXT.modeExteriorText }
      : mode === "open"
        ? { title: TEXT.modeInteriorTitle, text: TEXT.modeInteriorText }
        : { title: TEXT.modeConnectionsTitle, text: TEXT.modeConnectionsText };
  const color = selected ? categoryColor(selected) : TEAL_LIGHT;
  const categoryLabel = selected
    ? selected.category === "external"
      ? TEXT.selectedExternal
      : selected.category === "socket"
        ? TEXT.selectedSocket
        : TEXT.selectedInternal
    : mode === "external"
      ? TEXT.exterior
      : mode === "open"
        ? TEXT.open
        : TEXT.connections;

  return (
    <div className="flex h-full flex-col">
      {/* intestazione */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-6 py-4">
        <p className="truncate whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{TEXT.defaultProductName.split(" · ")[0]}</p>
        <span className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.07] bg-black/30 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-400" aria-live="polite">
          <span className={`h-1.5 w-1.5 rounded-full transition-[background-color,box-shadow] duration-500 ${active ? "bg-[#ff3b30] shadow-[0_0_10px_#ff3b30]" : "bg-zinc-600"}`} />
          {active ? TEXT.ledOn : TEXT.ledOff}
        </span>
      </div>

      {/* scheda del componente o della modalità */}
      <div key={`${mode}-${selected?.id ?? "intro"}`} className="s3d-fade-up border-b border-white/[0.06] px-6 py-6">
        <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }} />
          {categoryLabel}
        </span>
        <h3 className="mt-3 text-[26px] font-semibold leading-tight tracking-tight text-zinc-50">{selected?.label ?? intro.title}</h3>
        {selected && <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color }}>{selected.spec}</p>}
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">{selected?.description ?? intro.text}</p>
      </div>

      {/* elenco */}
      <div className="s3d-scroll flex-1 space-y-6 px-5 py-6 lg:overflow-y-auto">
        {mode === "external" && (
          <>
            <PartGroup title={TEXT.groupControls} ids={EXTERNAL_IDS} selectedId={selected?.id ?? null} onSelect={onSelect} />
            <PartGroup title={TEXT.groupSockets} ids={SOCKET_IDS} selectedId={selected?.id ?? null} onSelect={onSelect} />
          </>
        )}
        {mode === "open" && (
          <>
            <PartGroup title={TEXT.groupInside} ids={INSIDE_IDS} selectedId={selected?.id ?? null} onSelect={onSelect} />
            <PartGroup title={TEXT.groupBoard} ids={BOARD_IDS} selectedId={selected?.id ?? null} onSelect={onSelect} />
          </>
        )}
        {mode === "connections" && (
          <div>
            <SectionTitle>{TEXT.groupWires}</SectionTitle>
            <ul className="-mx-1 grid gap-1">
              {WIRE_GROUPS.map((group) => {
                const wires = WIRES.filter((wire) => wire.gruppo === group.id);
                const selectedGroup = activeWireGroup === group.id;
                return (
                  <li key={group.id}>
                    <button
                      type="button"
                      aria-pressed={selectedGroup}
                      onClick={() => onWireGroup(selectedGroup ? null : group.id)}
                      className={`w-full rounded-xl border px-3 py-3 text-left transition-[background-color,border-color] duration-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#2BC4C8] ${selectedGroup ? "border-white/[0.12] bg-white/[0.06]" : "border-transparent hover:border-white/[0.06] hover:bg-white/[0.03]"}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="h-[3px] w-6 rounded-full" style={{ backgroundColor: group.color, boxShadow: `0 0 10px ${group.color}66` }} />
                        <span className="flex-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-200">{group.label}</span>
                        <span className="text-[10px] text-zinc-500">{wires.length} {TEXT.wiresCount}</span>
                      </span>
                      {selectedGroup && (
                        <span className="s3d-fade-up mt-3 block space-y-1.5 border-t border-white/[0.06] pt-3">
                          <span className="block text-xs leading-relaxed text-zinc-400">{group.description}</span>
                          {wires.map((wire, index) => (
                            <span key={`${wire.da}-${wire.a}-${index}`} className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                              <span className="text-zinc-300">{wire.da}</span>
                              <span className="h-px flex-1 bg-white/[0.08]" />
                              <span className="text-zinc-300">{wire.a}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {mode !== "external" && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Thumbnail src={TEXTURES.internalImage} caption={TEXT.internalView} onOpen={() => onOpenLightbox(TEXTURES.internalImage, TEXT.internalView)} />
            <Thumbnail src={TEXTURES.wiringImage} caption={TEXT.wiringCaption} onOpen={() => onOpenLightbox(TEXTURES.wiringImage, TEXT.wiringCaption)} />
          </div>
        )}
      </div>
    </div>
  );
}


