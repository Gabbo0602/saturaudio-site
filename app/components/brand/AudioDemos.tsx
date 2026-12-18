"use client";

import { useRef, useState } from "react";
import Reveal from "./Reveal";
import styles from "./AudioDemos.module.css";

// Add a real file under public/audio and set src to its public URL to activate a demo.
type AudioDemo = { id: string; title: string; detail: string; src: string | null };

const demos: AudioDemo[] = [
  { id: "clean", title: "Clean / Bypass", detail: "Segnale senza saturazione", src: null },
  { id: "low", title: "Low Gain", detail: "Grana e dinamica", src: null },
  { id: "mid", title: "Mid Gain", detail: "Sustain e armoniche", src: null },
  { id: "high", title: "High Gain", detail: "Saturazione piena", src: null },
  { id: "tone", title: "Tone", detail: "Risposta del controllo tono", src: null },
] as const;

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
};

export default function AudioDemos() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const selectedDemo = demos.find((demo): demo is AudioDemo & { src: string } => demo.id === selectedId && typeof demo.src === "string") ?? null;

  const selectDemo = (id: string) => {
    const demo = demos.find((item): item is AudioDemo & { src: string } => item.id === id && typeof item.src === "string");
    if (!demo) return;
    setSelectedId(id);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || !selectedDemo) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
    }
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio || !selectedDemo) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    void audio.play().catch(() => setIsPlaying(false));
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio || !selectedDemo) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  return (
    <section id="demo-audio" className={styles.section} aria-labelledby="audio-title">
      <div className={styles.inner}>
        <Reveal className={styles.topline}>
          <span className={styles.marker}><i />04 / ASCOLTO</span>
          <span className={styles.edition}>SATURPEDAL · DER BENDER MK3 V.2</span>
        </Reveal>

        <div className={styles.layout}>
          <Reveal className={styles.editorial}>
            <p className={styles.eyebrow}>Una voce analogica, senza filtri</p>
            <h2 id="audio-title" className={styles.title}>HEAR THE<br /><span>DIFFERENCE.</span></h2>
            <p className={styles.intro}>
              Il germanio reagisce al tocco. Il SATURPEDAL passa da una grana sottile a un fuzz denso, lasciando emergere il carattere della chitarra.
            </p>
            <div className={styles.signalNote} aria-hidden="true">
              <span>INPUT</span><i /><b>GERMANIUM</b><i /><span>OUTPUT</span>
            </div>
          </Reveal>

          <Reveal delay={130} className={styles.playerShell}>
            <div className={styles.playerHeader}>
              <span className={styles.playerLabel}><i className={selectedDemo ? (isPlaying ? styles.liveDot : styles.readyDot) : ""} />SESSIONI D’ASCOLTO</span>
              <span className={styles.trackCount}>05 / 05</span>
            </div>

            <div className={styles.trackList} aria-label="Demo audio disponibili">
              {demos.map((demo, index) => {
                const available = Boolean(demo.src);
                const active = selectedDemo?.id === demo.id;
                return (
                  <button
                    className={`${styles.track} ${active ? styles.trackActive : ""}`}
                    key={demo.id}
                    type="button"
                    disabled={!available}
                    aria-pressed={active}
                    onClick={() => selectDemo(demo.id)}
                  >
                    <span className={styles.trackIndex}>{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.trackCopy}><strong>{demo.title}</strong><small>{demo.detail}</small></span>
                    <span className={styles.trackState}>{available ? (active ? "IN ASCOLTO" : "ASCOLTA") : "IN ARRIVO"}</span>
                    <span className={styles.trackArrow} aria-hidden="true">↗</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.transport}>
              <div className={styles.nowPlaying}>
                <span className={styles.nowPlayingMark} aria-hidden="true"><i /><i /><i /></span>
                <span><small>ORA IN RIPRODUZIONE</small><strong>{selectedDemo?.title ?? "Demo in arrivo"}</strong></span>
              </div>
              <div className={styles.controls}>
                <button className={styles.iconButton} type="button" onClick={restart} disabled={!selectedDemo} aria-label="Ricomincia dall’inizio">↺</button>
                <button className={styles.playButton} type="button" onClick={togglePlayback} disabled={!selectedDemo} aria-label={isPlaying ? "Metti in pausa" : "Riproduci"}>
                  {isPlaying ? <span className={styles.pauseIcon} aria-hidden="true" /> : <span className={styles.playIcon} aria-hidden="true" />}
                </button>
                <span className={styles.duration}>{formatTime(currentTime)} <i>/</i> {formatTime(duration)}</span>
              </div>
              <input
                className={styles.progress}
                aria-label="Avanzamento della demo"
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                disabled={!selectedDemo || duration === 0}
                onChange={(event) => seek(Number(event.target.value))}
                style={{ "--progress": `${duration ? (currentTime / duration) * 100 : 0}%` } as React.CSSProperties}
              />
            </div>

            {!selectedDemo && <p className={styles.comingSoon} role="status">Le registrazioni originali sono in preparazione. Le tracce si attiveranno qui appena disponibili.</p>}
            {selectedDemo && (
              <audio
                ref={audioRef}
                src={selectedDemo.src}
                preload="metadata"
                onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />
            )}
          </Reveal>
        </div>

        <div className={styles.footerLine}><span>REGISTRAZIONI REALI · NESSUNA SIMULAZIONE</span><span>05 STUDI SONORI <i /></span></div>
      </div>
    </section>
  );
}
