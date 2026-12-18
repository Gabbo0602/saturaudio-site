"use client";

import dynamic from "next/dynamic";

const Pedal3DSection = dynamic(() => import("../pedal3d/Pedal3D"), {
  ssr: false,
  loading: () => (
    <section id="pedale-3d" className="min-h-[760px] border-y border-white/[0.06] bg-[#050505] px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1360px]">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#28C5BE]">Esperienza interattiva</p>
        <div className="mt-8 min-h-[620px] animate-pulse rounded-[28px] border border-white/[0.07] bg-[#0b0c0d]" />
      </div>
    </section>
  ),
});

export default function ConfiguratorLoader() {
  return <Pedal3DSection />;
}
