"use client";

import { Suspense, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  CameraControls,
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  PerformanceMonitor,
  useTexture,
} from "@react-three/drei";
import { Bloom, EffectComposer, SMAA, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  BOARD_PADS,
  BOARD_RELIEF,
  BUILD,
  COLORS,
  INTERIOR_RELIEF,
  Relief,
  INTERIOR_HOTSPOTS,
  LIGHTING,
  PARTS,
  PedalPart,
  PartId,
  SCENE,
  TEXT,
  TEXTURES,
  VICE_CITY,
  WIRES,
  WireConnection,
  WireGroup,
} from "./data";
import {
  ConfiguratorStyles,
  InfoPanel,
  Lightbox,
  ModeSwitch,
  StageControls,
  StageLoader,
  EditionMode,
  EditionSwitch,
  ViewMode,
  WebGLFallback,
} from "./ui";

type Vec3 = [number, number, number];
type Crop = { left: number; right: number; top: number; bottom: number };

const W = BUILD.width;
const D = BUILD.depth;
const H = BUILD.height;
const T = BUILD.plate;
const BASE = BUILD.baseHeight;
const PIVOT: Vec3 = [-W / 2, BASE, 0];
const OPEN_SHIFT: Vec3 = [-BUILD.open.gap, H - 2 * BASE + BUILD.open.restLift, 0];
const PCB_TOP = BASE + BUILD.pcb.lift + BUILD.pcb.thickness;
const INTERIOR_Y = H - T - 0.12;

type SurfaceMaterials = {
  powderCoat: THREE.MeshPhysicalMaterial;
  interiorAluminium: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshPhysicalMaterial;
  photo: (map: THREE.Texture, roughness: number, metalness: number, lowPerformance: boolean) => THREE.MeshStandardMaterial;
  wireMaterial: (color: string) => THREE.MeshPhysicalMaterial;
  plastic: THREE.MeshPhysicalMaterial;
  plasticRed: THREE.MeshPhysicalMaterial;
  bakelite: THREE.MeshStandardMaterial;
  solder: THREE.MeshPhysicalMaterial;
  wire: THREE.MeshPhysicalMaterial;
  transistor: THREE.MeshPhysicalMaterial;
  electrolytic: THREE.MeshPhysicalMaterial;
  film: THREE.MeshPhysicalMaterial;
  blueResistor: THREE.MeshPhysicalMaterial;
  resistorBands: THREE.MeshStandardMaterial[];
  diodeGlass: THREE.MeshPhysicalMaterial;
  viceTop: THREE.MeshPhysicalMaterial;
  viceSide: THREE.MeshPhysicalMaterial;
  viceBase: THREE.MeshPhysicalMaterial;
  viceInteriorMask: THREE.MeshBasicMaterial;
  dispose: () => void;
};

function makeCastGrainTextures(castSurface = false): { roughness: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context unavailable");

  const image = context.createImageData(512, 512);
  const roughnessPixels = context.createImageData(512, 512);
  const hash = (x: number, y: number) => {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let y = 0; y < 512; y += 1) {
    for (let x = 0; x < 512; x += 1) {
      const fine = hash(x, y) - 0.5;
      const medium = hash(Math.floor(x / 4), Math.floor(y / 4)) - 0.5;
      const broad = hash(Math.floor(x / 16), Math.floor(y / 16)) - 0.5;
      const value = Math.max(0, Math.min(255, castSurface
        ? 128 + fine * 28 + medium * 43 + broad * 27
        : 128 + fine * 42 + medium * 30 + broad * 18));
      const roughness = Math.max(1, Math.min(255, castSurface
        ? 218 + fine * 12 + medium * 22 + broad * 27
        : 229 + fine * 8 + medium * 14 + broad * 18));
      const index = (y * 512 + x) * 4;
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
      // roughness texture stays near 1.0, varying the base roughness by about ±0.12.
      roughnessPixels.data[index] = roughness;
      roughnessPixels.data[index + 1] = roughness;
      roughnessPixels.data[index + 2] = roughness;
      roughnessPixels.data[index + 3] = 255;
    }
  }
  let seed = 193;
  // Keep the cast pitting fine and low contrast: broad isolated pixels read as digital noise at product scale.
  for (let index = 0; index < (castSurface ? 1120 : 720); index += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 512;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 512;
    const pixel = (y * 512 + x) * 4;
    const dot = index % 2 ? 252 : castSurface ? 198 : 205;
    const bumpDot = index % 2 ? (castSurface ? 148 : 158) : (castSurface ? 108 : 94);
    image.data[pixel] = bumpDot;
    image.data[pixel + 1] = bumpDot;
    image.data[pixel + 2] = bumpDot;
    roughnessPixels.data[pixel] = dot;
    roughnessPixels.data[pixel + 1] = dot;
    roughnessPixels.data[pixel + 2] = dot;
  }
  context.putImageData(image, 0, 0);
  const roughnessCanvas = document.createElement("canvas");
  roughnessCanvas.width = 512;
  roughnessCanvas.height = 512;
  const roughnessContext = roughnessCanvas.getContext("2d");
  if (!roughnessContext) return null;
  roughnessContext.putImageData(roughnessPixels, 0, 0);
  const textureOptions = (texture: THREE.CanvasTexture) => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 8);
    texture.needsUpdate = true;
    return texture;
  };
  return {
    roughness: textureOptions(new THREE.CanvasTexture(roughnessCanvas)),
    bump: textureOptions(new THREE.CanvasTexture(canvas)),
  };
}

function useSurfaceMaterials(lowPerformance: boolean): SurfaceMaterials {
  return useMemo(() => {
    const grain = lowPerformance ? null : makeCastGrainTextures();
    // Keep the enclosure's finish available in reduced-performance mode; the 512px maps are inexpensive and define its identity.
    const enclosureGrain = makeCastGrainTextures(true);
    const ownedMaterials: THREE.Material[] = [];
    const own = <T extends THREE.Material>(material: T): T => {
      ownedMaterials.push(material);
      return material;
    };
    const photoMaterials = new WeakMap<THREE.Texture, Map<string, THREE.MeshStandardMaterial>>();
    const wireMaterials = new Map<string, THREE.MeshPhysicalMaterial>();
    const powderRoughness = enclosureGrain?.roughness ?? null;
    powderRoughness?.repeat.set(4, 8);
    const powderBump = enclosureGrain?.bump ?? null;
    powderBump?.repeat.set(4, 8);
    const powderCoat = own(new THREE.MeshPhysicalMaterial({
      color: "#adb5b8",
      metalness: 0.82,
      roughness: 0.88,
      roughnessMap: powderRoughness,
      bumpMap: powderBump,
      bumpScale: 0.038,
      envMapIntensity: 0.72,
    }));
    powderCoat.name = "SATURAUDIO cast aluminium satin";
    const makeViceMaterial = (map: THREE.Texture | null) => own(new THREE.MeshPhysicalMaterial({
      color: VICE_CITY.shellColor,
      map,
      metalness: 0.32,
      roughness: 0.46,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
      roughnessMap: powderRoughness,
      bumpMap: powderBump,
      bumpScale: 0.018,
      envMapIntensity: 0.42,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const viceTop = makeViceMaterial(null);
    const viceSide = makeViceMaterial(null);
    const viceBase = makeViceMaterial(null);
    const viceInteriorMask = own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    const interiorAluminium = own(new THREE.MeshPhysicalMaterial({
      color: "#aeb2b5",
      metalness: 0.78,
      roughness: 0.62,
      roughnessMap: grain?.roughness ?? null,
      bumpMap: grain?.bump ?? null,
      bumpScale: lowPerformance ? 0 : 0.035,
      side: THREE.DoubleSide,
    }));
    const steel = own(new THREE.MeshPhysicalMaterial({
      color: "#e4e6e7",
      metalness: 0.92,
      roughness: 0.28,
    }));
    const photo = (map: THREE.Texture, roughness: number, metalness: number, isLowPerformance: boolean) => {
      const key = `${roughness}:${metalness}:${isLowPerformance}`;
      let variants = photoMaterials.get(map);
      if (!variants) {
        variants = new Map();
        photoMaterials.set(map, variants);
      }
      let material = variants.get(key);
      if (!material) {
        material = own(new THREE.MeshStandardMaterial({
          map,
          roughness,
          metalness,
          bumpMap: isLowPerformance ? null : map,
          bumpScale: isLowPerformance ? 0 : 0.025,
          envMapIntensity: 0.4,
        }));
        variants.set(key, material);
      }
      return material;
    };
    const wireMaterial = (color: string) => {
      let material = wireMaterials.get(color);
      if (!material) {
        material = own(new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0, clearcoat: 0.5, transparent: true, opacity: 1 }));
        wireMaterials.set(color, material);
      }
      return material;
    };
    const plastic = own(new THREE.MeshPhysicalMaterial({ color: "#17191b", roughness: 0.62, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.52 }));
    const plasticRed = own(new THREE.MeshPhysicalMaterial({ color: "#a9161c", roughness: 0.42, metalness: 0, clearcoat: 0.25 }));
    const bakelite = own(new THREE.MeshStandardMaterial({ color: "#a8692a", roughness: 0.72, metalness: 0 }));
    const solder = own(new THREE.MeshPhysicalMaterial({ color: "#c9cdd0", metalness: 0.8, roughness: 0.3 }));
    const wire = own(new THREE.MeshPhysicalMaterial({ color: "#303234", metalness: 0, roughness: 0.3, clearcoat: 0.5 }));
    const transistor = own(new THREE.MeshPhysicalMaterial({ color: "#181b1c", metalness: 0.9, roughness: 0.3, clearcoat: 0.22 }));
    const electrolytic = own(new THREE.MeshPhysicalMaterial({ color: "#263b72", metalness: 0, roughness: 0.25, clearcoat: 0.6 }));
    const film = own(new THREE.MeshPhysicalMaterial({ color: "#d8b63c", metalness: 0, roughness: 0.45 }));
    const blueResistor = own(new THREE.MeshPhysicalMaterial({ color: "#1584d4", roughness: 0.3, metalness: 0, clearcoat: 0.45 }));
    const resistorBands = ["#301d13", "#c4482d", "#d2ad39", "#6e3c2d", "#c6b99b"].map((color) => own(new THREE.MeshStandardMaterial({ color, roughness: 0.48 })));
    const diodeGlass = own(new THREE.MeshPhysicalMaterial({ color: "#a84f20", roughness: 0.22, metalness: 0, transmission: lowPerformance ? 0 : 0.28, thickness: 0.5, clearcoat: 0.45 }));
    const dispose = () => {
      ownedMaterials.forEach((material) => material.dispose());
      powderRoughness?.dispose();
      powderBump?.dispose();
      grain?.roughness.dispose();
      grain?.bump.dispose();
    };
    return { powderCoat, interiorAluminium, steel, photo, wireMaterial, plastic, plasticRed, bakelite, solder, wire, transistor, electrolytic, film, blueResistor, resistorBands, diodeGlass, viceTop, viceSide, viceBase, viceInteriorMask, dispose };
  }, [lowPerformance]);
}

const partById = (id: PartId) => PARTS.find((part) => part.id === id) as PedalPart;

/* ---------- Mappatura foto ⇄ superfici ---------- */

type PhotoSpec = { crop: Crop; flipU?: boolean; flipV?: boolean };

/** Punto dell'immagine (frazioni 0-1, origine in alto a sinistra) → coordinate locali del piano (x, y). */
function photoToPlane(spec: PhotoSpec, image: [number, number], width: number, height: number): [number, number] {
  const { crop, flipU, flipV } = spec;
  let s = (image[0] - crop.left) / (crop.right - crop.left);
  let t = 1 - (image[1] - crop.top) / (crop.bottom - crop.top);
  if (flipU) s = 1 - s;
  if (flipV) t = 1 - t;
  return [(s - 0.5) * width, (t - 0.5) * height];
}

function insetCrop(crop: Crop, insetX: number, insetY: number): Crop {
  const w = crop.right - crop.left;
  const h = crop.bottom - crop.top;
  return { left: crop.left + insetX * w, right: crop.right - insetX * w, top: crop.top + insetY * h, bottom: crop.bottom - insetY * h };
}

const TOP_FACE_W = W - 2 * BUILD.wall;
const TOP_FACE_D = D - 2 * BUILD.wall;
const TOP_SPEC: PhotoSpec = { crop: insetCrop(BUILD.crops.top, BUILD.wall / W, BUILD.wall / D) };
const INSIDE_SPEC: PhotoSpec = {
  crop: insetCrop(BUILD.crops.inside, BUILD.insideWallInPhoto / W, BUILD.insideWallInPhoto / D),
  flipU: true,
  flipV: true,
};
const PCB_SPEC: PhotoSpec = { crop: BUILD.crops.pcb };

/** Comandi sul coperchio: posizione nella foto ritagliata (0-1) → mondo, pedale chiuso. */
function controlPosition(id: keyof typeof BUILD.controls): Vec3 {
  const [u, v] = BUILD.controls[id];
  return [(u - 0.5) * W, H, (v - 0.5) * D];
}

/** Punto della foto interna → coordinate locali del guscio (prima della rotazione). */
function interiorLocal(image: [number, number]): Vec3 {
  const [x, y] = photoToPlane(INSIDE_SPEC, image, TOP_FACE_W, TOP_FACE_D);
  // piano ruotato di +90° su X: y locale → +z
  return [x, INTERIOR_Y, y];
}

/** Trasformazione del guscio aperto (rotazione di 180° attorno alla cerniera + traslazione). */
function openWorld(local: Vec3): Vec3 {
  const [x, y, z] = local;
  return [2 * PIVOT[0] - x + OPEN_SHIFT[0], 2 * PIVOT[1] - y + OPEN_SHIFT[1], z];
}

function boardLocal(image: [number, number]): Vec3 {
  const [x, y] = photoToPlane(PCB_SPEC, image, BUILD.pcb.width, BUILD.pcb.depth);
  return [x, PCB_TOP + 0.12, BUILD.pcb.centerZ - y];
}

function socketPosition(id: "input" | "output" | "dc"): Vec3 {
  const r = BUILD.cornerRadius;
  if (id === "dc") {
    const s = (BUILD.dcJack.u - r / W) / (1 - (2 * r) / W);
    const x = (s - 0.5) * (W - 2 * r);
    return [-x, H * (1 - BUILD.dcJack.v), -D / 2 - 0.3];
  }
  const u = id === "input" ? BUILD.jack.inputU : BUILD.jack.outputU;
  const s = (u - r / D) / (1 - (2 * r) / D);
  const x = (s - 0.5) * (D - 2 * r);
  const y = H * (1 - BUILD.jack.v);
  return id === "input" ? [W / 2 + 0.3, y, -x] : [-W / 2 - 0.3, y, x];
}

function dampValue(current: number, target: number, delta: number, smoothTime = 0.16) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-delta / smoothTime));
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- Texture ---------- */

function usePhotoTexture(texture: THREE.Texture, spec: PhotoSpec) {
  const gl = useThree((state) => state.gl);
  const activeMap = useRef<THREE.Texture | null>(null);
  const map = useMemo(() => {
    const map = texture.clone();
    const { crop, flipU, flipV } = spec;
    const w = crop.right - crop.left;
    const h = crop.bottom - crop.top;
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = gl.capabilities.getMaxAnisotropy();
    map.repeat.set(flipU ? -w : w, flipV ? -h : h);
    map.offset.set(flipU ? crop.right : crop.left, flipV ? 1 - crop.top : 1 - crop.bottom);
    map.needsUpdate = true;
    return map;
  }, [gl, spec, texture]);
  useEffect(() => {
    activeMap.current = map;
    return () => {
      activeMap.current = null;
      queueMicrotask(() => {
        if (activeMap.current !== map) map.dispose();
      });
    };
  }, [map]);
  return map;
}

function PhotoPlane({
  texture,
  map: preparedMap,
  materials,
  spec,
  width,
  height,
  position,
  rotation,
  roughness = 0.62,
  metalness = 0,
  lowPerformance = false,
}: {
  texture: THREE.Texture;
  map?: THREE.Texture;
  materials: SurfaceMaterials;
  spec: PhotoSpec;
  width: number;
  height: number;
  position: Vec3;
  rotation: Vec3;
  roughness?: number;
  metalness?: number;
  lowPerformance?: boolean;
}) {
  const ownMap = usePhotoTexture(texture, spec);
  const map = preparedMap ?? ownMap;
  const material = materials.photo(map, roughness, metalness, lowPerformance);
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={[width, height]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

/* ---------- Etichette ---------- */

/** Componente selezionato, condiviso con i punti luminosi della scena. */
const SelectedPartContext = createContext<PartId | null>(null);
const LightModeContext = createContext(false);

/** Punto luminoso interattivo: il nome compare al passaggio del mouse, al focus o alla selezione. */
function Label({
  part,
  position,
  visible,
  hovered,
  onSelect,
  facing,
}: {
  part: PedalPart;
  position: Vec3;
  visible: boolean;
  hovered: boolean;
  onSelect: (id: PartId) => void;
  facing?: Vec3;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const camera = useThree((state) => state.camera);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const selected = useContext(SelectedPartContext) === part.id;
  const lightMode = useContext(LightModeContext);
  useFrame(() => {
    if (!facing || !wrapper.current) return;
    direction.set(camera.position.x - position[0], camera.position.y - position[1], camera.position.z - position[2]);
    const seen = direction.x * facing[0] + direction.y * facing[1] + direction.z * facing[2] > 0;
    wrapper.current.style.visibility = seen ? "visible" : "hidden";
  });
  const color = part.category === "external" ? "#F08A3C" : "#2BC4C8";
  const showName = hovered || selected;
  if (lightMode && !visible) return null;
  return (
    <Html center position={position} zIndexRange={[20, 0]}>
      <div
        ref={wrapper}
        className={`group relative transition-opacity duration-300 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          aria-hidden={!visible}
          aria-label={`${part.label}: ${part.spec}`}
          aria-pressed={selected}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(part.id);
          }}
          className={`relative grid h-7 w-7 place-items-center rounded-full outline-none ${visible ? "pointer-events-auto" : "pointer-events-none"}`}
        >
          <span className="s3d-halo absolute inset-[9px] rounded-full" style={{ backgroundColor: color }} />
          <span
            className={`absolute rounded-full border transition-[inset,background-color] duration-300 ${selected ? "inset-[5px]" : "inset-[7px] group-hover:inset-[6px] group-focus-within:inset-[6px]"}`}
            style={{ borderColor: `${color}cc`, backgroundColor: selected ? `${color}33` : "rgba(0,0,0,0.45)" }}
          />
          <span className="relative h-[7px] w-[7px] rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}, 0 0 2px #fff` }} />
        </button>
        <span
          className={`pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#111315]/90 px-2.5 py-1.5 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md transition-[opacity,transform] duration-300 ${showName ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"}`}
        >
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-50">{part.label}</span>
          <span className="block text-[9px] uppercase tracking-[0.14em]" style={{ color }}>{part.spec}</span>
        </span>
      </div>
    </Html>
  );
}

function Pickable({
  id,
  onSelect,
  onHover,
  children,
}: {
  id: PartId;
  onSelect: (id: PartId) => void;
  onHover: (id: PartId | null) => void;
  children: React.ReactNode;
}) {
  return (
    <group
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        onHover(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "auto";
      }}
    >
      {children}
    </group>
  );
}

function HitArea({ position, size }: { position: Vec3; size: Vec3 }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ---------- Comandi 3D sul coperchio ---------- */

function HexNut({ radius, height, y, material }: { radius: number; height: number; y: number; material: THREE.Material }) {
  const profile = useMemo(() => [
    new THREE.Vector2(radius * 0.82, 0),
    new THREE.Vector2(radius, height * 0.14),
    new THREE.Vector2(radius, height * 0.86),
    new THREE.Vector2(radius * 0.82, height),
  ], [height, radius]);
  return (
    <mesh position={[0, y - height / 2, 0]} castShadow material={material}>
      <latheGeometry args={[profile, 6]} />
    </mesh>
  );
}

function makeSplinedShaft(radius: number, height: number) {
  const fluteCount = 24;
  const radialSegments = 144;
  const rings: [number, number, number][] = [
    [0, radius * 0.78, 0.25],
    [height * 0.08, radius * 0.94, 0.65],
    [height * 0.16, radius, 1],
    [height * 0.84, radius, 1],
    [height * 0.94, radius * 0.96, 0.7],
    [height, radius * 0.78, 0.25],
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  rings.forEach(([y, ringRadius, fluteDepth], ringIndex) => {
    for (let segment = 0; segment <= radialSegments; segment += 1) {
      const angle = (segment / radialSegments) * Math.PI * 2;
      const spline = Math.cos(angle * fluteCount);
      const r = ringRadius * (1 + 0.014 * spline * fluteDepth);
      positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
      if (ringIndex === 0 || segment === radialSegments) continue;
      const current = ringIndex * (radialSegments + 1) + segment;
      const previous = current - radialSegments - 1;
      indices.push(previous, current, previous + 1, current, current + 1, previous + 1);
    }
  });
  const bottomCenter = positions.length / 3;
  positions.push(0, 0, 0);
  const topCenter = positions.length / 3;
  positions.push(0, height, 0);
  const topRing = (rings.length - 1) * (radialSegments + 1);
  for (let segment = 0; segment < radialSegments; segment += 1) {
    indices.push(bottomCenter, segment, segment + 1);
    indices.push(topCenter, topRing + segment + 1, topRing + segment);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function Knob({ id, hovered, materials, editionMix }: { id: "level" | "gain" | "tone"; hovered: boolean; materials: SurfaceMaterials; editionMix: React.MutableRefObject<number> }) {
  const k = BUILD.knob;
  const shaftGeometry = useMemo(() => makeSplinedShaft(k.shaftRadius, k.shaftHeight), [k.shaftHeight, k.shaftRadius]);
  return (
    <group position={controlPosition(id)}>
      <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.steel}>
        <torusGeometry args={[k.nutRadius * 0.72, 0.24, 8, 48]} />
      </mesh>
      <HexNut radius={k.nutRadius} height={k.nutHeight} y={k.nutHeight / 2} material={materials.steel} />
      <mesh position={[0, k.nutHeight, 0]} castShadow material={materials.steel} geometry={shaftGeometry} />
      <mesh position={[0, k.nutHeight + k.shaftHeight + 0.03, 0]}>
        <boxGeometry args={[1, 0.04, 0.12]} />
        <meshBasicMaterial color={hovered ? COLORS.orangeHover : "#343638"} />
      </mesh>
      <ViceKnobCap id={id} hovered={hovered} mix={editionMix} y={k.nutHeight + 0.8} />
    </group>
  );
}

/* Manopola della VI Special Edition: cappuccio scanalato viola con inserto in alluminio e indice bianco. */
const VICE_KNOB = { radius: 7.5, skirtHeight: 9.2, flutes: 16, fluteDepth: 0.55, topHeight: 1.6, insertRatio: 0.74, pointerAngle: { level: 3.75, gain: 4.05, tone: 3.9 } } as const;

function makeFlutedSkirt(): THREE.BufferGeometry {
  const { radius, skirtHeight, flutes, fluteDepth } = VICE_KNOB;
  const shape = new THREE.Shape();
  const steps = flutes * 12;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius - fluteDepth * Math.pow(0.5 - 0.5 * Math.cos(a * flutes), 1.6);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const bevel = 0.35;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: skirtHeight - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 4 });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  // leggera conicità verso l'alto, come i cappucci reali
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const t = THREE.MathUtils.clamp(pos.getY(i) / skirtHeight, 0, 1);
    const k = 1 - 0.06 * t;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function makeBrushedTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#c9ccd0";
    ctx.fillRect(0, 0, size, size);
    for (let r = 1; r < size / 2; r += 1) {
      const v = 175 + Math.round(Math.random() * 60);
      ctx.strokeStyle = `rgba(${v},${v + 2},${v + 5},0.55)`;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ViceKnobCap({ id, hovered, mix, y }: { id: "level" | "gain" | "tone"; hovered: boolean; mix: React.MutableRefObject<number>; y: number }) {
  const group = useRef<THREE.Group>(null);
  const skirt = useMemo(() => makeFlutedSkirt(), []);
  const brushed = useMemo(() => makeBrushedTexture(), []);
  const plastic = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#6d1f9c", roughness: 0.34, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.2, sheenColor: new THREE.Color("#b07ad6") }), []);
  const aluminium = useMemo(() => new THREE.MeshPhysicalMaterial({ map: brushed, color: "#ffffff", metalness: 0.55, roughness: 0.32, clearcoat: 0.25, envMapIntensity: 1.3 }), [brushed]);
  const pointer = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f2f2f2", roughness: 0.5 }), []);
  useEffect(() => () => {
    skirt.dispose();
    brushed.dispose();
    plastic.dispose();
    aluminium.dispose();
    pointer.dispose();
  }, [skirt, brushed, plastic, aluminium, pointer]);
  useFrame(() => {
    if (!group.current) return;
    const t = THREE.MathUtils.smoothstep(mix.current, 0.15, 0.85);
    group.current.visible = t > 0.01;
    group.current.scale.setScalar(0.6 + 0.4 * t);
    group.current.position.y = y + (1 - t) * 6;
    plastic.emissive.set(hovered ? "#3a0f55" : "#000000");
  });
  const { radius, skirtHeight, topHeight, insertRatio } = VICE_KNOB;
  const topY = skirtHeight;
  const insertR = radius * insertRatio;
  return (
    <group ref={group} position={[0, y, 0]} rotation={[0, VICE_KNOB.pointerAngle[id], 0]} visible={false}>
      <mesh geometry={skirt} material={plastic} castShadow receiveShadow />
      {/* bordo superiore in plastica attorno all'inserto */}
      <mesh position={[0, topY + topHeight / 2 - 0.2, 0]} material={plastic} castShadow>
        <cylinderGeometry args={[radius * 0.9, radius * 0.93, topHeight, 64]} />
      </mesh>
      <mesh position={[0, topY + topHeight - 0.12, 0]} material={aluminium}>
        <cylinderGeometry args={[insertR, insertR, 0.3, 64]} />
      </mesh>
      {/* indice: tacca sull'inserto e linea lungo il fianco */}
      <mesh position={[radius * 0.5, topY + topHeight + 0.05, 0]} material={pointer}>
        <boxGeometry args={[radius * 0.62, 0.08, 0.5]} />
      </mesh>
      <mesh position={[radius * 0.93 - 0.05, topY * 0.55, 0]} rotation={[0, 0, 0.06]} material={pointer}>
        <boxGeometry args={[0.18, topY * 0.95, 0.55]} />
      </mesh>
    </group>
  );
}

function Led({ active, hovered, materials, lowPerformance }: { active: boolean; hovered: boolean; materials: SurfaceMaterials; lowPerformance: boolean }) {
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  useFrame((_, delta) => {
    if (!material.current) return;
    material.current.emissiveIntensity = dampValue(material.current.emissiveIntensity, active ? 2.6 : hovered ? 0.6 : 0.15, delta, 0.18);
  });
  const l = BUILD.led;
  return (
    <group position={controlPosition("led")}>
      <mesh position={[0, 0, 0]} castShadow material={materials.steel}>
        <latheGeometry args={[[new THREE.Vector2(l.bezelRadius * 0.82, 0), new THREE.Vector2(l.bezelRadius, l.bezelHeight * 0.18), new THREE.Vector2(l.bezelRadius, l.bezelHeight * 0.82), new THREE.Vector2(l.bezelRadius * 0.86, l.bezelHeight)], 32]} />
      </mesh>
      <mesh position={[0, l.bezelHeight, 0]} scale={[1, 0.76, 1]}>
        <sphereGeometry args={[l.lensRadius, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial ref={material} color="#8f0d0d" emissive={COLORS.led} emissiveIntensity={0.15} roughness={0.1} metalness={0} transmission={lowPerformance ? 0 : 0.6} thickness={lowPerformance ? 0 : 2} ior={1.5} />
      </mesh>
      <mesh position={[0, l.bezelHeight + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.steel}>
        <torusGeometry args={[l.lensRadius * 1.06, 0.12, 8, 48]} />
      </mesh>
      {active && <pointLight color={COLORS.led} intensity={0.22} distance={25} decay={2} position={[0, l.bezelHeight + 2, 0]} />}
    </group>
  );
}

function Footswitch({ pressed, materials }: { pressed: boolean; materials: SurfaceMaterials }) {
  const button = useRef<THREE.Group>(null);
  const f = BUILD.footswitch;
  useFrame((_, delta) => {
    if (!button.current) return;
    button.current.position.y = dampValue(button.current.position.y, pressed ? -f.travel : 0, delta, 0.05);
  });
  return (
    <group position={controlPosition("footswitch")}>
      {[0.35, 1.05, 1.75, 2.45].map((thread) => <mesh key={thread} position={[0, f.nutHeight + thread, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.steel}>
        <torusGeometry args={[f.collarRadius * 0.9, 0.12, 6, 48]} />
      </mesh>)}
      <HexNut radius={f.nutRadius} height={f.nutHeight} y={f.nutHeight / 2} material={materials.steel} />
      <mesh position={[0, f.nutHeight, 0]} castShadow material={materials.steel}>
        <latheGeometry args={[[new THREE.Vector2(f.collarRadius * 0.82, 0), new THREE.Vector2(f.collarRadius * 0.94, 0.18), new THREE.Vector2(f.collarRadius, f.collarHeight * 0.12), new THREE.Vector2(f.collarRadius, f.collarHeight * 0.72), new THREE.Vector2(f.collarRadius * 0.96, f.collarHeight * 0.86), new THREE.Vector2(f.collarRadius * 0.78, f.collarHeight)], 64]} />
      </mesh>
      <group ref={button}>
        <mesh position={[0, f.nutHeight + f.collarHeight, 0]} castShadow material={materials.steel}>
          <latheGeometry args={[[new THREE.Vector2(f.buttonRadius * 0.72, 0), new THREE.Vector2(f.buttonRadius * 0.9, 0.16), new THREE.Vector2(f.buttonRadius, 0.46), new THREE.Vector2(f.buttonRadius, f.buttonHeight * 0.54), new THREE.Vector2(f.buttonRadius * 0.98, f.buttonHeight * 0.66), new THREE.Vector2(f.buttonRadius * 0.91, f.buttonHeight * 0.77), new THREE.Vector2(f.buttonRadius * 0.78, f.buttonHeight * 0.86), new THREE.Vector2(f.buttonRadius * 0.58, f.buttonHeight * 0.92), new THREE.Vector2(f.buttonRadius * 0.3, f.buttonHeight * 0.95), new THREE.Vector2(0, f.buttonHeight)], 64]} />
        </mesh>
      </group>
    </group>
  );
}


/* ---------- Prese sui lati, in rilievo ---------- */

function JackSocket({ materials }: { materials: SurfaceMaterials }) {
  // asse locale +y verso l'esterno della parete
  return (
    <group>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[7.1, 6.85, 0.48, 64, 1]} />
        <primitive object={materials.steel} attach="material" />
      </mesh>
      <HexNut radius={6.3} height={2.5} y={1.85} material={materials.steel} />
      <mesh position={[0, 3.1 + 0.9, 0]} castShadow>
        <cylinderGeometry args={[4.72, 4.58, 1.8, 64, 1, true]} />
        <meshPhysicalMaterial color="#e4e6e7" metalness={1} roughness={0.22} side={THREE.DoubleSide} />
      </mesh>
      {[0.25, 0.85, 1.45].map((offset) => (
        <mesh key={offset} position={[0, 3.1 + offset, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.62, 0.12, 6, 40]} />
          <primitive object={materials.steel} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 4.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.3, 4.6, 40]} />
        <primitive object={materials.steel} attach="material" />
      </mesh>
      <mesh position={[0, 5.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.18, 3.42, 48]} />
        <meshStandardMaterial color="#aeb3b7" metalness={0.92} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.95, 0]}>
        <cylinderGeometry args={[3.18, 3.34, 2.2, 48, 1, true]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.6} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.3, 32]} />
        <meshStandardMaterial color="#030303" roughness={0.9} />
      </mesh>
    </group>
  );
}

function DcSocket({ hovered, materials }: { hovered: boolean; materials: SurfaceMaterials }) {
  const housing = useMemo(() => new RoundedBoxGeometry(12.6, 3.2, 17, 4, 0.8), []);
  return (
    <group>
      <mesh position={[0, 1.6, 0]} castShadow geometry={housing} material={materials.plastic}>
        {hovered && <meshPhysicalMaterial color="#253d42" roughness={0.55} metalness={0} />}
      </mesh>
      <mesh position={[0, 3.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.1, 3.9, 40]} />
        <primitive object={materials.steel} attach="material" />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[3.1, 3.1, 1.6, 32, 1, true]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.8} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.1, 32]} />
        <meshStandardMaterial color="#020202" roughness={1} />
      </mesh>
      <mesh position={[0, 2.3, 0]} castShadow>
        <cylinderGeometry args={[0.95, 0.95, 1.6, 20]} />
        <meshStandardMaterial color="#d8c27a" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

function SocketRelief({ id, hovered, materials }: { id: "input" | "output" | "dc"; hovered: boolean; materials: SurfaceMaterials }) {
  const [x, y, z] = socketPosition(id);
  if (id === "dc") {
    return (
      <group position={[x, y, -D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <DcSocket hovered={hovered} materials={materials} />
      </group>
    );
  }
  return (
    <group position={[id === "input" ? W / 2 : -W / 2, y, z]} rotation={[0, 0, id === "input" ? -Math.PI / 2 : Math.PI / 2]}>
      <JackSocket materials={materials} />
    </group>
  );
}

/* ---------- Guscio superiore (scatola con comandi) ---------- */

type Textures = {
  inside: THREE.Texture;
  pcb: THREE.Texture;
  viceDecal: THREE.Texture;
};

const R = BUILD.cornerRadius;
const BEVEL = 1.4;
const BASE_BEVEL = 0.6;
/** Quota reale della faccia superiore del coperchio (estrusione + smussi). */
const LID_TOP = H - T + BEVEL + Math.max(T - 2 * BEVEL, 0.1) + BEVEL;

function roundedRect(width: number, depth: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -depth / 2;
  const r = Math.max(0.2, radius);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + depth - r);
  shape.absarc(x + width - r, y + depth - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + depth);
  shape.absarc(x + r, y + depth - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

function projectCastUV(geometry: THREE.BufferGeometry) {
  const projected = geometry.index ? geometry.toNonIndexed() : geometry;
  const positions = projected.attributes.position;
  const uv = new Float32Array(positions.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const edge2 = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 3) {
    a.fromBufferAttribute(positions, index);
    b.fromBufferAttribute(positions, index + 1);
    c.fromBufferAttribute(positions, index + 2);
    normal.subVectors(b, a).cross(edge2.subVectors(c, a)).normalize();
    const horizontal = Math.abs(normal.y) >= Math.abs(normal.x) && Math.abs(normal.y) >= Math.abs(normal.z);
    const xFacing = Math.abs(normal.x) >= Math.abs(normal.z);
    for (let vertex = index; vertex < index + 3; vertex += 1) {
      const x = positions.getX(vertex);
      const y = positions.getY(vertex);
      const z = positions.getZ(vertex);
      if (horizontal) {
        uv[vertex * 2] = x / W + 0.5;
        uv[vertex * 2 + 1] = z / D + 0.5;
      } else if (xFacing) {
        uv[vertex * 2] = (z / D + 0.5) * 2;
        uv[vertex * 2 + 1] = (y / H) * 0.258;
      } else {
        uv[vertex * 2] = x / W + 0.5;
        uv[vertex * 2 + 1] = (y / H) * 0.258;
      }
    }
  }
  projected.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return projected;
}

function assignSurfaceGroups(geometry: THREE.BufferGeometry, classify: (normal: THREE.Vector3, center: THREE.Vector3) => number) {
  const positions = geometry.attributes.position;
  geometry.clearGroups();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const center = new THREE.Vector3();
  let groupStart = 0;
  let groupMaterial = -1;
  for (let index = 0; index < positions.count; index += 3) {
    a.fromBufferAttribute(positions, index);
    b.fromBufferAttribute(positions, index + 1);
    c.fromBufferAttribute(positions, index + 2);
    normal.subVectors(b, a).cross(c.clone().sub(a)).normalize();
    center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    const materialIndex = classify(normal, center);
    if (groupMaterial === -1) groupMaterial = materialIndex;
    if (materialIndex !== groupMaterial) {
      geometry.addGroup(groupStart, index - groupStart, groupMaterial);
      groupStart = index;
      groupMaterial = materialIndex;
    }
  }
  if (groupStart < positions.count) geometry.addGroup(groupStart, positions.count - groupStart, groupMaterial);
  return geometry;
}

/** Guscio della scatola: pareti con angoli arrotondati e coperchio con bordo smussato. */
function useEnclosureGeometry() {
  return useMemo(() => {
    const outer = roundedRect(W, D, R);
    outer.holes.push(roundedRect(W - 2 * BUILD.wall, D - 2 * BUILD.wall, R - BUILD.wall * 0.6) as unknown as THREE.Path);
    // le pareti salgono fino al tratto dritto del coperchio, così non resta un gradino tra i due
    const wallHeight = H - T + BEVEL - BASE;
    const walls = new THREE.ExtrudeGeometry(outer, { depth: wallHeight, bevelEnabled: false, curveSegments: 32 });
    walls.rotateX(-Math.PI / 2);
    walls.translate(0, BASE, 0);
    const projectedWalls = assignSurfaceGroups(projectCastUV(walls), (normal, center) => {
      const horizontal = Math.abs(normal.y) > 0.78;
      if (horizontal) return center.y > H - 4 ? 0 : 1;
      return normal.x * center.x + normal.z * center.z > 0 ? 2 : 1;
    });

    const lid = new THREE.ExtrudeGeometry(roundedRect(W - 2 * BEVEL, D - 2 * BEVEL, R - BEVEL), {
      depth: T - 2 * BEVEL > 0 ? T - 2 * BEVEL : 0.1,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 10,
      curveSegments: 32,
    });
    lid.rotateX(-Math.PI / 2);
    lid.translate(0, H - T + BEVEL, 0);
    const projectedLid = assignSurfaceGroups(projectCastUV(lid), (normal) => normal.y > 0.72 ? 0 : normal.y < -0.72 ? 1 : 2);

    const base = new THREE.ExtrudeGeometry(roundedRect(W - 2 * BASE_BEVEL, D - 2 * BASE_BEVEL, R - BASE_BEVEL), {
      depth: BASE - 2 * BASE_BEVEL,
      bevelEnabled: true,
      bevelThickness: BASE_BEVEL,
      bevelSize: BASE_BEVEL,
      bevelSegments: 5,
      curveSegments: 32,
    });
    base.rotateX(-Math.PI / 2);
    base.translate(0, BASE_BEVEL, 0);
    const projectedBase = assignSurfaceGroups(projectCastUV(base), (normal) => {
      if (normal.y > 0.72) return 1;
      if (normal.y < -0.72) return 0;
      return 2;
    });
    return { walls: projectedWalls, lid: projectedLid, base: projectedBase };
  }, []);
}

/* ---------- Componenti in rilievo con la foto proiettata sopra ---------- */

type Projection = {
  image: [number, number];
  spec: PhotoSpec;
  planeWidth: number;
  planeDepth: number;
  /** punto della foto (frazioni) → x, z nel sistema del gruppo */
  toLocal: (image: [number, number]) => Vec3;
  /** x, z nel sistema del gruppo → coordinate (s, t) del piano della foto */
  toST: (x: number, z: number) => [number, number];
  surfaceY: number;
  direction: 1 | -1;
  limits?: { x: number; z: number };
};

function projectUV(geometry: THREE.BufferGeometry, toST: (x: number, z: number) => [number, number]) {
  const position = geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const [s, t] = toST(position.getX(i), position.getZ(i));
    uv[i * 2] = s;
    uv[i * 2 + 1] = t;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

function ReliefParts({ items, projection, map, materials, lowPerformance }: { items: Relief[]; projection: Projection; map: THREE.Texture; materials: SurfaceMaterials; lowPerformance: boolean }) {
  const { spec, planeWidth, planeDepth, image, toLocal, toST, surfaceY, direction, limits } = projection;
  const mmPerPxX = planeWidth / ((spec.crop.right - spec.crop.left) * image[0]);
  const mmPerPxZ = planeDepth / ((spec.crop.bottom - spec.crop.top) * image[1]);

  const meshes = useMemo(() => {
    type ReliefMesh = { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] };
    const result: ReliefMesh[] = [];
    const photo = materials.photo(map, 0.6, 0, lowPerformance);
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], uv = true) => {
      result.push({ geometry: uv ? projectUV(geometry, toST) : geometry, material });
    };
    const rounded = (width: number, height: number, depth: number, radius = 0.65) => {
      const maxRadius = Math.max(0.2, Math.min(radius, width / 2 - 0.01, height / 2 - 0.01, depth / 2 - 0.01));
      return new RoundedBoxGeometry(width, height, depth, 3, maxRadius);
    };
    const terminalGeometry = (width: number, depth: number, sign: 1 | -1) => {
      const shape = new THREE.Shape();
      shape.moveTo(-width / 2, -depth / 2);
      shape.lineTo(width / 2, -depth / 2);
      shape.lineTo(width / 2, depth / 2);
      shape.lineTo(-width / 2, depth / 2);
      shape.closePath();
      const hole = new THREE.Path();
      hole.absarc(0, depth * 0.2, Math.min(width, depth) * 0.18, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 16 });
      geometry.rotateX(sign < 0 ? Math.PI / 2 : -Math.PI / 2);
      return geometry;
    };
    const addSolder = (x: number, y: number, z: number, radius = 0.36) => {
      const geometry = new THREE.SphereGeometry(radius, 12, 8);
      geometry.scale(1, 0.42, 1);
      geometry.translate(x, y, z);
      add(geometry, materials.solder);
    };
    const addTerminal = (x: number, z: number, width: number, depth: number, y: number) => {
      const geometry = terminalGeometry(width, depth, direction);
      geometry.translate(x, y, z);
      add(geometry, materials.steel);
      addSolder(x, y + direction * 0.55, z + depth * 0.22, 0.32);
    };
    const addTube = (points: Vec3[], radius: number, material: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
      add(new THREE.TubeGeometry(curve, 14, radius, 6, false), material);
    };
    for (const item of items) {
      const [x, , z] = toLocal([item.at[0] / image[0], item.at[1] / image[1]]);
      if (item.kind === "axial") {
        const length = item.lengthPx * (item.axis === "x" ? mmPerPxX : mmPerPxZ);
        const bodyRadius = item.radius;
        const resistor = item.part === "resistor";
        const diode = item.part === "diodeGlass" || item.part === "diodeBlack";
        const bodyLength = length * (resistor ? 0.39 : diode ? 0.34 : 0.58);
        const body = new THREE.CapsuleGeometry(bodyRadius * (resistor ? 1.65 : diode ? 1.55 : 1.8), Math.max(0.1, bodyLength - 2 * bodyRadius), 8, 20);
        if (item.axis === "z") body.rotateX(Math.PI / 2);
        else body.rotateZ(Math.PI / 2);
        body.translate(x, surfaceY + direction * (bodyRadius * 1.65), z);
        const bodyMat = resistor ? materials.blueResistor : item.part === "diodeGlass" ? materials.diodeGlass : materials.plastic;
        add(body, bodyMat);
        if (resistor) {
          for (let band = 0; band < materials.resistorBands.length; band += 1) {
            const offset = (band - 2) * bodyLength * 0.17;
            const stripe = new THREE.CylinderGeometry(bodyRadius * 1.68, bodyRadius * 1.68, bodyRadius * 0.42, 16);
            if (item.axis === "z") stripe.rotateX(Math.PI / 2);
            else stripe.rotateZ(Math.PI / 2);
            stripe.translate(x + (item.axis === "x" ? offset : 0), surfaceY + direction * bodyRadius * 1.65, z + (item.axis === "z" ? offset : 0));
            add(stripe, materials.resistorBands[band]);
          }
        } else if (item.part === "diodeBlack") {
          const band = new THREE.CylinderGeometry(bodyRadius * 1.58, bodyRadius * 1.58, bodyRadius * 0.34, 24);
          if (item.axis === "z") band.rotateX(Math.PI / 2); else band.rotateZ(Math.PI / 2);
          band.translate(x + (item.axis === "x" ? bodyLength * 0.28 : 0), surfaceY + direction * bodyRadius * 1.55, z + (item.axis === "z" ? bodyLength * 0.28 : 0));
          add(band, materials.steel);
        } else if (item.part === "diodeGlass") {
          const band = new THREE.CylinderGeometry(bodyRadius * 1.58, bodyRadius * 1.58, bodyRadius * 0.22, 24);
          if (item.axis === "x") band.rotateZ(Math.PI / 2); else band.rotateX(Math.PI / 2);
          band.translate(x, surfaceY + direction * bodyRadius * 1.55, z);
          add(band, materials.solder);
        }
        const leadLength = Math.max(0.8, length * 0.18);
        for (const sign of [-1, 1]) {
          const lead = new THREE.CylinderGeometry(0.11, 0.11, leadLength, 10);
          if (item.axis === "z") lead.rotateX(Math.PI / 2);
          else lead.rotateZ(Math.PI / 2);
          const endX = x + (item.axis === "x" ? sign * (length / 2 - leadLength / 2) : 0);
          const endZ = z + (item.axis === "z" ? sign * (length / 2 - leadLength / 2) : 0);
          lead.translate(endX, surfaceY + direction * 0.12, endZ);
          add(lead, materials.steel);
          addSolder(endX, surfaceY + direction * 0.08, endZ, resistor ? 0.16 : 0.19);
        }
        continue;
      }

      let sx: number;
      let sz: number;
      if (item.kind === "cylinder") {
        const radius = item.radiusPx * (mmPerPxX + mmPerPxZ) / 2;
        sx = radius * 2;
        sz = radius * 2;
        const side = item.part === "pot" || item.part === "led" || item.part === "transistor" ? materials.steel
            : item.part === "electrolytic" ? materials.electrolytic
              : materials.solder;
        const domeDepth = item.part === "pot" ? Math.min(1.1, item.height * 0.18) : 0;
        const bodyHeight = item.height - domeDepth;
        const geometry = new THREE.CylinderGeometry(radius, radius, bodyHeight, 48);
        geometry.translate(x, surfaceY + (direction * bodyHeight) / 2, z);
        const capMaterials: THREE.Material[] = direction === 1 ? [side, item.part === "transistor" || item.part === "electrolytic" ? side : photo, side] : [side, side, item.part === "transistor" || item.part === "electrolytic" ? side : photo];
        add(geometry, capMaterials);

        if (item.part === "pot") {
          const back = new THREE.SphereGeometry(radius * 0.94, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
          back.rotateX(direction < 0 ? Math.PI : 0);
          back.scale(1, domeDepth / radius, 1);
          back.translate(x, surfaceY + direction * bodyHeight, z);
          add(back, photo);
          for (let index = 0; index < 4; index += 1) {
            const angle = index * Math.PI / 2 + Math.PI / 4;
            const tabX = x + Math.cos(angle) * radius * 0.78;
            const tabZ = z + Math.sin(angle) * radius * 0.78;
            const tab = rounded(radius * 0.22, 0.45, radius * 0.18, 0.4);
            tab.rotateY(-angle);
            tab.translate(tabX, surfaceY + direction * (item.height * 0.82), tabZ);
            add(tab, materials.steel);
          }
        } else if (item.part === "led") {
          for (const sign of [-1, 1]) {
            addTube([
              [x + sign * radius * 0.32, surfaceY + direction * item.height, z],
              [x + sign * radius * 0.4, surfaceY + direction * (item.height * 0.58), z + 0.3],
              [x + sign * radius * 0.4, surfaceY + direction * 0.12, z + 0.6],
            ], 0.16, materials.steel);
            addSolder(x + sign * radius * 0.4, surfaceY + direction * 0.12, z + 0.6, 0.28);
          }
        } else if (item.part === "transistor") {
          const capHeight = Math.min(1.45, item.height * 0.24);
          const capProfile = [
            new THREE.Vector2(radius * 0.9, 0),
            new THREE.Vector2(radius, capHeight * 0.12),
            new THREE.Vector2(radius * 0.98, capHeight * 0.28),
            new THREE.Vector2(radius * 0.9, capHeight * 0.52),
            new THREE.Vector2(radius * 0.72, capHeight * 0.76),
            new THREE.Vector2(radius * 0.43, capHeight * 0.93),
            new THREE.Vector2(0, capHeight),
          ];
          const dome = new THREE.LatheGeometry(capProfile, 48);
          if (direction < 0) dome.rotateX(Math.PI);
          dome.translate(x, surfaceY + direction * (item.height - capHeight), z);
          add(dome, materials.steel);
          const flange = new THREE.TorusGeometry(radius * 0.9, Math.min(0.35, radius * 0.1), 6, 32);
          flange.rotateX(Math.PI / 2);
          flange.translate(x, surfaceY + direction * 0.55, z);
          add(flange, materials.steel);
          const lip = new THREE.TorusGeometry(radius * 0.94, 0.16, 8, 48);
          lip.rotateX(Math.PI / 2);
          lip.translate(x, surfaceY + direction * (item.height - capHeight * 0.06), z);
          add(lip, materials.steel);
          for (let pin = 0; pin < 3; pin += 1) {
            const angle = pin * Math.PI * 2 / 3 + Math.PI / 2;
            const lead = new THREE.CylinderGeometry(0.13, 0.13, Math.max(1.2, item.height * 0.55), 10);
            const leadLength = Math.max(1.2, item.height * 0.55);
            lead.translate(x + Math.cos(angle) * radius * 0.42, surfaceY + direction * (leadLength / 2 + 0.08), z + Math.sin(angle) * radius * 0.42);
            add(lead, materials.steel);
            addSolder(x + Math.cos(angle) * radius * 0.42, surfaceY + direction * 0.08, z + Math.sin(angle) * radius * 0.42, 0.22);
          }
        } else if (item.part === "electrolytic") {
          const cap = new THREE.CylinderGeometry(radius * 0.89, radius * 0.89, Math.max(0.18, item.height * 0.12), 40);
          cap.translate(x, surfaceY + direction * (item.height - item.height * 0.06), z);
          add(cap, materials.steel);
        }
        continue;
      }

      sx = item.sizePx[0] * mmPerPxX;
      sz = item.sizePx[1] * mmPerPxZ;
      let cx = x;
      let cz = z;
      if (limits) {
        const left = Math.max(cx - sx / 2, -limits.x);
        const right = Math.min(cx + sx / 2, limits.x);
        const near = Math.max(cz - sz / 2, -limits.z);
        const far = Math.min(cz + sz / 2, limits.z);
        sx = right - left;
        sz = far - near;
        cx = (left + right) / 2;
        cz = (near + far) / 2;
      }

      if (item.part === "lugs") {
        const backplate = rounded(sx * 0.88, 0.55, sz * 0.78, 0.4);
        backplate.translate(cx, surfaceY + direction * 0.35, cz);
        add(backplate, materials.bakelite);
        for (let index = 0; index < 3; index += 1) {
          const terminalX = cx + (index - 1) * sx * 0.26;
          addTerminal(terminalX, cz, sx * 0.16, sz * 0.72, surfaceY + direction * 0.85);
          addTube([
            [terminalX, surfaceY + direction * 1.1, cz],
            [terminalX + sx * 0.025, surfaceY + direction * 2.2, cz + sz * 0.18],
            [terminalX + sx * 0.04, surfaceY + direction * 0.15, cz + sz * 0.28],
          ], 0.2, materials.wire);
        }
      } else if (item.part === "jack") {
        const bar = Math.max(0.55, Math.min(sx, sz) * 0.09);
        const centerY = surfaceY + direction * item.height * 0.5;
        const rails = [
          [cx - sx / 2 + bar / 2, centerY, cz, bar, item.height, sz],
          [cx + sx / 2 - bar / 2, centerY, cz, bar, item.height, sz],
          [cx, centerY, cz - sz / 2 + bar / 2, sx, item.height, bar],
          [cx, centerY, cz + sz / 2 - bar / 2, sx, item.height, bar],
        ];
        rails.forEach(([rx, ry, rz, rw, rh, rd]) => {
          const frame = rounded(rw, rh, rd, 0.45);
          frame.translate(rx, ry, rz);
          add(frame, materials.steel);
        });
        const axis = cx < 0 ? -1 : 1;
        const bushing = new THREE.CylinderGeometry(1.65, 1.8, sx * 0.62, 24);
        bushing.rotateZ(Math.PI / 2);
        bushing.translate(cx + axis * sx * 0.06, surfaceY + direction * item.height * 0.48, cz);
        add(bushing, materials.steel);
        const isolator = new THREE.TorusGeometry(2.15, 0.35, 8, 24);
        isolator.rotateY(Math.PI / 2);
        isolator.translate(cx + axis * sx * 0.34, surfaceY + direction * item.height * 0.48, cz);
        add(isolator, materials.bakelite);
        for (let index = 0; index < 2; index += 1) {
          const side = index ? 1 : -1;
          addTube([
            [cx + side * sx * 0.28, centerY, cz - sz * 0.22],
            [cx + side * sx * 0.17, centerY + direction * 0.9, cz],
            [cx + side * sx * 0.3, centerY, cz + sz * 0.22],
          ], 0.32, materials.steel);
          addTerminal(cx + side * sx * 0.22, cz + sz * 0.34, sx * 0.18, sz * 0.2, surfaceY + direction * (item.height - 0.8));
        }
      } else if (item.part === "dc") {
        const housing = rounded(sx * 0.78, item.height, sz * 0.72, 0.8);
        housing.translate(cx, surfaceY + direction * item.height / 2, cz);
        add(housing, materials.plastic);
        for (let index = -1; index <= 1; index += 1) {
            addTerminal(cx + index * sx * 0.24, cz, sx * 0.13, sz * 0.55, surfaceY + direction * (item.height - 0.55));
        }
      } else if (item.part === "switch") {
        const housing = rounded(sx * 0.82, item.height, sz * 0.82, 0.9);
        housing.translate(cx, surfaceY + direction * item.height / 2, cz);
        add(housing, materials.plasticRed);
        for (let row = -1; row <= 1; row += 1) {
          for (let col = -1; col <= 1; col += 1) {
            const px = cx + col * sx * 0.27;
            const pz = cz + row * sz * 0.27;
            const stem = new THREE.CylinderGeometry(0.42, 0.5, 1.15, 12);
            stem.translate(px, surfaceY + direction * (item.height + 0.05), pz);
            add(stem, materials.steel);
            const collar = new THREE.CylinderGeometry(0.72, 0.72, 0.22, 16);
            collar.translate(px, surfaceY + direction * (item.height + 0.68), pz);
            add(collar, materials.solder);
            const terminal = new THREE.CylinderGeometry(0.24, 0.3, 2.4, 10);
            terminal.translate(px, surfaceY + direction * (item.height - 1.35), pz);
            add(terminal, materials.steel);
            addSolder(px, surfaceY + direction * (item.height - 0.1), pz, 0.38);
          }
        }
      } else if (item.part === "film") {
        const body = rounded(sx * 0.94, item.height, sz * 0.94, 0.75);
        body.translate(cx, surfaceY + direction * item.height / 2, cz);
        add(body, materials.film);
        for (const sign of [-1, 1]) {
          const lead = new THREE.CylinderGeometry(0.12, 0.12, 1.15, 10);
          lead.translate(cx + sign * sx * 0.34, surfaceY + direction * 0.22, cz);
          add(lead, materials.steel);
          addSolder(cx + sign * sx * 0.34, surfaceY + direction * 0.08, cz, 0.22);
        }
      }
    }
    return result;
  }, [direction, image, items, limits, lowPerformance, map, materials, mmPerPxX, mmPerPxZ, surfaceY, toLocal, toST]);

  return (
    <>
      {meshes.map((mesh, index) => (
        <mesh key={index} geometry={mesh.geometry} material={mesh.material} castShadow receiveShadow />
      ))}
    </>
  );
}

const INTERIOR_PROJECTION: Projection = {
  image: [1024, 1536],
  spec: INSIDE_SPEC,
  planeWidth: TOP_FACE_W,
  planeDepth: TOP_FACE_D,
  toLocal: (image) => interiorLocal(image),
  // piano ruotato +90° su X: X piano = x, Y piano = z
  toST: (x, z) => [x / TOP_FACE_W + 0.5, z / TOP_FACE_D + 0.5],
  surfaceY: INTERIOR_Y,
  direction: -1,
  limits: { x: W / 2 - BUILD.wall - 0.2, z: D / 2 - BUILD.wall - 0.2 },
};

const BOARD_PROJECTION: Projection = {
  image: [1536, 1024],
  spec: PCB_SPEC,
  planeWidth: BUILD.pcb.width,
  planeDepth: BUILD.pcb.depth,
  toLocal: (image) => boardLocal(image),
  // piano ruotato -90° su X: X piano = x, Y piano = centerZ - z
  toST: (x, z) => [x / BUILD.pcb.width + 0.5, (BUILD.pcb.centerZ - z) / BUILD.pcb.depth + 0.5],
  surfaceY: PCB_TOP + 0.04,
  direction: 1,
};

/** Grafica della Special Edition sul coperchio: piano appena sopra la faccia piana, in dissolvenza con la scocca. */
/** Scocca della Special Edition: lo stesso materiale esterno passa dall'alluminio al viola satinato. */
function ShellTint({ material, mix }: { material: THREE.MeshPhysicalMaterial; mix: React.MutableRefObject<number> }) {
  const target = useRef(material);
  useEffect(() => {
    target.current = material;
  }, [material]);
  const from = useMemo(() => ({ color: material.color.clone(), metalness: material.metalness, roughness: material.roughness, clearcoat: material.clearcoat, bump: material.bumpScale }), [material]);
  const to = useMemo(() => new THREE.Color(VICE_CITY.shellColor), []);
  useFrame(() => {
    const t = THREE.MathUtils.smoothstep(mix.current, 0, 1);
    const m = target.current;
    if (m !== material) return;
    m.color.copy(from.color).lerp(to, t);
    m.metalness = THREE.MathUtils.lerp(from.metalness, 0.3, t);
    m.roughness = THREE.MathUtils.lerp(from.roughness, 0.56, t);
    m.clearcoat = THREE.MathUtils.lerp(from.clearcoat, 0.28, t);
    m.bumpScale = THREE.MathUtils.lerp(from.bump, from.bump * 0.35, t);
  });
  return null;
}

function ViceDecal({ texture, mix }: { texture: THREE.Texture; mix: React.MutableRefObject<number> }) {
  const gl = useThree((state) => state.gl);
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(() => {
    const map = texture.clone();
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = gl.capabilities.getMaxAnisotropy();
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map,
      color: "#c9d0d8",
      roughness: 0.72,
      metalness: 0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.6,
      envMapIntensity: 0.18,
      specularIntensity: 0.35,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, [gl, texture]);
  useEffect(() => () => {
    material.map?.dispose();
    material.dispose();
  }, [material]);
  useFrame(() => {
    if (!mesh.current) return;
    const opacity = THREE.MathUtils.smoothstep(mix.current, 0, 1);
    (mesh.current.material as THREE.MeshPhysicalMaterial).opacity = opacity;
    mesh.current.visible = opacity > 0.003;
  });
  return (
    <mesh ref={mesh} position={[0, LID_TOP + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material} renderOrder={4} receiveShadow>
      <planeGeometry args={[TOP_FACE_W, TOP_FACE_D]} />
    </mesh>
  );
}

function Shell({
  textures,
  materials,
  editionMix,
  mode,
  active,
  hovered,
  onSelect,
  onHover,
  lowPerformance,
}: {
  textures: Textures;
  materials: SurfaceMaterials;
  editionMix: React.MutableRefObject<number>;
  mode: ViewMode;
  active: boolean;
  hovered: PartId | null;
  onSelect: (id: PartId) => void;
  onHover: (id: PartId | null) => void;
  lowPerformance: boolean;
}) {
  const hinge = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const open = mode !== "external";
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!pressed) return;
    const timer = window.setTimeout(() => setPressed(false), 160);
    return () => window.clearTimeout(timer);
  }, [pressed]);

  useFrame((_, delta) => {
    if (!hinge.current) return;
    const step = delta / BUILD.open.duration;
    progress.current = THREE.MathUtils.clamp(progress.current + (open ? step : -step), 0, 1);
    const t = easeInOutCubic(progress.current);
    hinge.current.rotation.z = Math.PI * t;
    hinge.current.position.set(
      PIVOT[0] + OPEN_SHIFT[0] * t,
      PIVOT[1] + OPEN_SHIFT[1] * t + BUILD.open.arc * Math.sin(Math.PI * t),
      0,
    );
  });

  const enclosure = useEnclosureGeometry();
  const insideMap = usePhotoTexture(textures.inside, INSIDE_SPEC);
  const seamGeometry = useMemo(() => {
    const points = roundedRect(W + 0.12, D + 0.12, R + 0.06).getPoints(160);
    return new THREE.BufferGeometry().setFromPoints(points.map((point) => new THREE.Vector3(point.x, BASE + 0.05, point.y)));
  }, []);
  const seamMaterial = useMemo(() => new THREE.LineBasicMaterial({ color: "#3e4246", transparent: true, opacity: 0.85 }), []);
  const select = (id: PartId) => {
    if (id === "footswitch") setPressed(true);
    onSelect(id);
  };

  return (
    <group ref={hinge} position={PIVOT}>
      <group position={[-PIVOT[0], -PIVOT[1], 0]}>
        {/* scatola pressofusa: pareti arrotondate e coperchio smussato */}
      <mesh geometry={enclosure.walls} castShadow receiveShadow material={[materials.powderCoat, materials.interiorAluminium, materials.powderCoat]} />
      <mesh geometry={enclosure.lid} castShadow receiveShadow material={[materials.powderCoat, materials.interiorAluminium, materials.powderCoat]} />
      <ShellTint material={materials.powderCoat} mix={editionMix} />
      <ViceDecal texture={textures.viceDecal} mix={editionMix} />
        <lineLoop geometry={seamGeometry} visible={!open} renderOrder={5}>
          <primitive object={seamMaterial} attach="material" />
        </lineLoop>
        <PhotoPlane texture={textures.inside} map={insideMap} spec={INSIDE_SPEC} width={TOP_FACE_W} height={TOP_FACE_D} position={[0, INTERIOR_Y, 0]} rotation={[Math.PI / 2, 0, 0]} roughness={0.68} materials={materials} lowPerformance={lowPerformance} />
        <ReliefParts items={INTERIOR_RELIEF} projection={INTERIOR_PROJECTION} map={insideMap} materials={materials} lowPerformance={lowPerformance} />
        {/* colonnine delle viti negli angoli */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (W / 2 - BUILD.wall - 2), BASE + (H - T - BASE) / 2, sz * (D / 2 - BUILD.wall - 2)]} castShadow receiveShadow>
            <cylinderGeometry args={[3.2, 3.2, H - T - BASE, 24]} />
            <primitive object={materials.interiorAluminium} attach="material" />
          </mesh>
        )))}
        {/* comandi */}
        {(["level", "gain", "tone"] as const).map((id) => (
          <Pickable key={id} id={id} onSelect={select} onHover={onHover}>
            <Knob id={id} hovered={hovered === id} materials={materials} editionMix={editionMix} />
          </Pickable>
        ))}
        <Pickable id="led" onSelect={select} onHover={onHover}>
          <Led active={active} hovered={hovered === "led"} materials={materials} lowPerformance={lowPerformance} />
        </Pickable>
        <Pickable id="footswitch" onSelect={select} onHover={onHover}>
          <Footswitch pressed={pressed} materials={materials} />
        </Pickable>
        {(["level", "gain", "tone", "led", "footswitch"] as const).map((id) => {
          const [x, y, z] = controlPosition(id);
          const lift = id === "footswitch" ? 16 : id === "led" ? 7 : 15;
          return <Label key={id} part={partById(id)} position={[x, y + lift, z]} visible={!open} hovered={hovered === id} onSelect={select} />;
        })}

        {/* prese (pedale chiuso) */}
        {(["input", "output", "dc"] as const).map((id) => {
          const [x, y, z] = socketPosition(id);
          const size: Vec3 = id === "dc" ? [11, 11, 1.5] : [1.5, 11, 11];
          const offset: Vec3 = id === "dc" ? [0, 8, -9] : [id === "input" ? 10 : -10, 8, 0];
          return (
            <Pickable key={id} id={id} onSelect={select} onHover={onHover}>
              <SocketRelief id={id} hovered={hovered === id} materials={materials} />
              <HitArea position={[x, y, z]} size={size} />
              <Label part={partById(id)} position={[x + offset[0], y + offset[1], z + offset[2]]} visible={!open} hovered={hovered === id} onSelect={select} facing={id === "dc" ? [0, 0, -1] : [id === "input" ? 1 : -1, 0, 0]} />
            </Pickable>
          );
        })}

        {/* punti sulla foto interna (pedale aperto) */}
        {INTERIOR_HOTSPOTS.map(({ id, position }) => {
          const local = interiorLocal(position);
          return (
            <Pickable key={`inside-${id}`} id={id} onSelect={select} onHover={onHover}>
              <HitArea position={[local[0], local[1] - 7, local[2]]} size={[12, 12, 12]} />
              <Label part={partById(id)} position={[local[0], local[1] - 14, local[2] + 8]} visible={open} hovered={hovered === id} onSelect={select} />
            </Pickable>
          );
        })}
      </group>
    </group>
  );
}

/* ---------- Fondo con piastra ---------- */

function Base({
  textures,
  materials,
  editionMix,
  mode,
  hovered,
  onSelect,
  onHover,
  lowPerformance,
}: {
  textures: Textures;
  materials: SurfaceMaterials;
  editionMix: React.MutableRefObject<number>;
  mode: ViewMode;
  hovered: PartId | null;
  onSelect: (id: PartId) => void;
  onHover: (id: PartId | null) => void;
  lowPerformance: boolean;
}) {
  const open = mode !== "external";
  const p = BUILD.pcb;
  const standoffs: Vec3[] = [
    [-p.width / 2 + p.standoffInset, BASE + p.lift / 2, p.centerZ - p.depth / 2 + p.standoffInset],
    [p.width / 2 - p.standoffInset, BASE + p.lift / 2, p.centerZ - p.depth / 2 + p.standoffInset],
    [-p.width / 2 + p.standoffInset, BASE + p.lift / 2, p.centerZ + p.depth / 2 - p.standoffInset],
    [p.width / 2 - p.standoffInset, BASE + p.lift / 2, p.centerZ + p.depth / 2 - p.standoffInset],
  ];
  const internalParts = PARTS.filter((part) => part.category === "internal");
  const enclosure = useEnclosureGeometry();
  const pcbMap = usePhotoTexture(textures.pcb, PCB_SPEC);
  const pcbOutline = useMemo(() => new RoundedBoxGeometry(p.width, p.thickness, p.depth, 4, 0.45), [p.depth, p.thickness, p.width]);

  return (
    <group>
      <mesh geometry={enclosure.base} castShadow receiveShadow material={[materials.powderCoat, materials.interiorAluminium, materials.powderCoat]} />
      {standoffs.map((position, index) => (
        <mesh key={index} position={position} castShadow material={materials.steel}>
          <cylinderGeometry args={[p.standoffRadius, p.standoffRadius, p.lift, 6]} />
        </mesh>
      ))}
      <mesh geometry={pcbOutline} position={[0, BASE + p.lift + p.thickness / 2, p.centerZ]} castShadow receiveShadow>
        <meshStandardMaterial color="#3d5a2a" roughness={0.6} />
      </mesh>
      <PhotoPlane texture={textures.pcb} map={pcbMap} spec={PCB_SPEC} width={p.width} height={p.depth} position={[0, PCB_TOP + 0.04, p.centerZ]} rotation={[-Math.PI / 2, 0, 0]} roughness={0.58} materials={materials} lowPerformance={lowPerformance} />
      <ReliefParts items={BOARD_RELIEF} projection={BOARD_PROJECTION} map={pcbMap} materials={materials} lowPerformance={lowPerformance} />
      {internalParts.map((part) => {
        const local = boardLocal(part.position);
        return (
          <Pickable key={part.id} id={part.id} onSelect={onSelect} onHover={onHover}>
            <HitArea position={[local[0], local[1] + 4, local[2]]} size={[6, 8, 6]} />
            <Label part={part} position={[local[0], local[1] + 10, local[2] + 3]} visible={open} hovered={hovered === part.id} onSelect={onSelect} />
          </Pickable>
        );
      })}
    </group>
  );
}

/* ---------- Fili ---------- */

function Wire({ wire, index, visible, dimmed, onSelect, materials }: { wire: WireConnection; index: number; visible: boolean; dimmed: boolean; onSelect: (group: WireGroup) => void; materials: SurfaceMaterials }) {
  const geometry = useMemo(() => {
    const pad = BOARD_PADS.find((item) => item.id === wire.fromPad);
    const hotspot = INTERIOR_HOTSPOTS.find((item) => item.id === wire.toPart);
    if (!pad || !hotspot) return null;
    const start = new THREE.Vector3(...boardLocal(pad.position));
    const end = new THREE.Vector3(...openWorld(interiorLocal(hotspot.position)));
    const top = Math.max(start.y, end.y) + BUILD.wire.maxLift * (0.6 + 0.4 * ((index % 3) / 2));
    const curve = new THREE.CatmullRomCurve3([
      start,
      new THREE.Vector3(start.x - 4, top - 2, start.z + (index % 2 ? 2 : -2)),
      new THREE.Vector3((start.x + end.x) / 2, top, (start.z + end.z) / 2),
      new THREE.Vector3(end.x + 4, top - 3, end.z),
      end,
    ]);
    const radiusVariation = 1 + ((((index * 7) % 5) - 2) * 0.05);
    return new THREE.TubeGeometry(curve, 96, BUILD.wire.radius * radiusVariation, 10, false);
  }, [index, wire]);
  const progress = useRef(0);
  const material = materials.wireMaterial(wire.colore);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame((_, delta) => {
    if (!geometry || !materialRef.current) return;
    const target = visible ? 1 : 0;
    const speed = delta / BUILD.wire.drawDuration;
    progress.current = THREE.MathUtils.clamp(progress.current + (visible ? speed : -speed * 2), 0, target === 1 ? 1 + index * BUILD.wire.stagger : 1);
    const drawn = THREE.MathUtils.clamp(progress.current - (visible ? index * BUILD.wire.stagger : 0), 0, 1);
    const count = geometry.index ? geometry.index.count : 0;
    geometry.setDrawRange(0, Math.floor((count * drawn) / 6) * 6);
    materialRef.current.opacity = dampValue(materialRef.current.opacity, dimmed ? 0.2 : 1, delta, 0.15);
  });

  if (!geometry) return null;
  return (
    <mesh
      geometry={geometry}
      castShadow
      onClick={(event) => {
        event.stopPropagation();
        onSelect(wire.gruppo);
      }}
    >
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
  );
}

/** Luci dello studio: identiche per entrambe le edizioni (cambia solo la scocca). */
/* Luce viola sotto il pedale: solo nella VI Special Edition, entra e esce con la transizione. */
function makeUnderglowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(128, 128, 8, 128, 128, 124);
  gradient.addColorStop(0, "rgba(128, 74, 255, 0.62)");
  gradient.addColorStop(0.35, "rgba(105, 50, 222, 0.34)");
  gradient.addColorStop(0.72, "rgba(75, 35, 155, 0.10)");
  gradient.addColorStop(1, "rgba(45, 20, 100, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const UNDERGLOW_LIGHTS: { position: Vec3; intensity: number; color: string; distance: number }[] = [
  { position: [0, -0.55, 0], intensity: 250, color: "#8958ff", distance: 145 },
  { position: [-22, -0.55, -12], intensity: 75, color: "#6133c4", distance: 90 },
  { position: [22, -0.55, 12], intensity: 75, color: "#6133c4", distance: 90 },
];

function ViceUnderGlow({ mix }: { mix: React.MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const texture = useMemo(() => makeUnderglowTexture(), []);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  useEffect(() => () => {
    texture?.dispose();
  }, [texture]);
  useFrame(() => {
    const t = THREE.MathUtils.smoothstep(mix.current, 0, 1);
    if (group.current) group.current.visible = t > 0.003;
    if (glow.current) glow.current.opacity = 0.55 * t;
    lights.current.forEach((light, i) => {
      if (light) light.intensity = UNDERGLOW_LIGHTS[i].intensity * t;
    });
  });
  return (
    <group ref={group} visible={false}>
      {texture && (
        <mesh position={[0, -1.35, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <planeGeometry args={[138, 178]} />
          <meshBasicMaterial ref={glow} map={texture} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {UNDERGLOW_LIGHTS.map((light, i) => (
        <pointLight
          key={i}
          ref={(node) => {
            lights.current[i] = node;
          }}
          position={light.position}
          color={light.color}
          intensity={0}
          distance={light.distance}
          decay={2}
        />
      ))}
    </group>
  );
}

/* Ombra morbida precalcolata: sostituisce le ContactShadows sui telefoni. */
function makeBlobTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,0.85)");
  gradient.addColorStop(0.55, "rgba(0,0,0,0.45)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function BlobShadow() {
  const texture = useMemo(() => makeBlobTexture(), []);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return (
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[W * 1.7, D * 1.45]} />
      <meshBasicMaterial map={texture} transparent opacity={0.8} depthWrite={false} />
    </mesh>
  );
}

function StudioLights({ lowPerformance }: { lowPerformance: boolean }) {
  return (
    <>
      <ambientLight intensity={0.38} color="#ffffff" />
      <directionalLight position={[-90, 200, 120]} intensity={1.85} color={COLORS.mainLight} castShadow={!lowPerformance} shadow-mapSize={[2048, 2048]} shadow-camera-left={-120} shadow-camera-right={120} shadow-camera-top={120} shadow-camera-bottom={-120} shadow-bias={-0.0004} />
      <directionalLight position={[-160, 60, -120]} intensity={0.42} color="#D86D1D" />
      <directionalLight position={[160, 60, -120]} intensity={0.38} color="#0F8F95" />
      <directionalLight position={[120, 90, 160]} intensity={0.42} color="#ffffff" />
    </>
  );
}

function PedalScene({
  mode,
  edition,
  selected,
  active,
  onToggle,
  onSelect,
  onHover,
  hovered,
  activeWireGroup,
  onWireGroup,
  onFirstInteraction,
  reducedMotion,
  lowPerformance,
}: {
  mode: ViewMode;
  edition: EditionMode;
  selected: PartId | null;
  active: boolean;
  onToggle: () => void;
  onSelect: (id: PartId | null) => void;
  onHover: (id: PartId | null) => void;
  hovered: PartId | null;
  activeWireGroup: WireGroup | null;
  onWireGroup: (group: WireGroup | null) => void;
  onFirstInteraction: () => void;
  reducedMotion: boolean;
  lowPerformance: boolean;
}) {
  const [inside, pcb, viceDecal] = useTexture([
    TEXTURES.inside.src,
    TEXTURES.board.src,
    VICE_CITY.decalSrc,
  ]);
  const textures: Textures = { inside, pcb, viceDecal };
  const materials = useSurfaceMaterials(lowPerformance);
  const activeMaterials = useRef<SurfaceMaterials | null>(null);
  useEffect(() => {
    activeMaterials.current = materials;
    return () => {
      activeMaterials.current = null;
      queueMicrotask(() => {
        if (activeMaterials.current !== materials) materials.dispose();
      });
    };
  }, [materials]);
  const controls = useRef<CameraControls>(null);
  const pedalRoot = useRef<THREE.Group>(null);
  const autoRotate = useRef(true);
  const editionMix = useRef(0);
  const transition = useRef<{ from: number; target: number; elapsed: number; duration: number; active: boolean; restoreAutoRotate: boolean }>({ from: 0, target: 0, elapsed: 0, duration: VICE_CITY.transitionSeconds, active: false, restoreAutoRotate: true });
  const modeRef = useRef(mode);
  const smoothTime = reducedMotion ? SCENE.reducedMotionDuration : SCENE.smoothTime;

  useEffect(() => {
    const state = transition.current;
    if (!state.active) state.restoreAutoRotate = autoRotate.current;
    state.from = editionMix.current;
    state.target = edition === "viceCity" ? 1 : 0;
    state.elapsed = 0;
    state.duration = reducedMotion ? 0.08 : VICE_CITY.transitionSeconds;
    state.active = Math.abs(state.target - state.from) > 0.001;
    if (!state.active) return;
    autoRotate.current = false;
    if (reducedMotion) {
      editionMix.current = state.target;
      state.active = false;
      autoRotate.current = state.restoreAutoRotate;
    }
  }, [edition, reducedMotion]);

  /* Inquadratura adattiva: le posizioni di BUILD.camera restano quelle di riferimento,
     la distanza si allarga sugli schermi stretti e la vista aperta scende sotto il selettore. */
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const aspectRef = useRef(aspect);
  const goHome = useCallback((animate: boolean) => {
    const cam = BUILD.camera;
    const external = modeRef.current === "external";
    const position = external ? cam.closedPosition : cam.openPosition;
    const target = external ? cam.closedTarget : cam.openTarget;
    const reference = external ? 1.45 : 1.5;
    // Su schermi verticali (telefono) la camera arretra di più, così il pedale entra tutto nell'inquadratura.
    const ratio = THREE.MathUtils.clamp(reference / aspectRef.current, 1, 3);
    const factor = Math.pow(ratio, aspectRef.current < 1 ? 1.02 : 0.75) * (external ? 1 : 0.94);
    const shift: Vec3 = external ? [0, 0, 0] : [-5, 0, -9];
    const tx = target[0] + shift[0];
    const ty = target[1] + shift[1];
    const tz = target[2] + shift[2];
    controls.current?.setLookAt(
      tx + (position[0] - target[0]) * factor,
      ty + (position[1] - target[1]) * factor,
      tz + (position[2] - target[2]) * factor,
      tx,
      ty,
      tz,
      animate,
    );
  }, []);

  useEffect(() => {
    goHome(false);
  }, [goHome]);

  useEffect(() => {
    aspectRef.current = aspect;
    goHome(false);
  }, [aspect, goHome]);

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== "external") autoRotate.current = false;
    goHome(true);
  }, [goHome, mode]);

  useFrame((_, delta) => {
    const state = transition.current;
    if (state.active) {
      state.elapsed = Math.min(state.duration, state.elapsed + delta);
      const progress = state.duration > 0 ? state.elapsed / state.duration : 1;
      const eased = easeInOutCubic(progress);
      editionMix.current = THREE.MathUtils.lerp(state.from, state.target, eased);
      if (!reducedMotion && controls.current) {
        const direction = state.target > state.from ? 1 : -1;
        const normalizedVelocity = Math.sin(Math.PI * progress) / 0.637;
        if (pedalRoot.current) pedalRoot.current.rotation.y += direction * 0.72 * normalizedVelocity * delta / state.duration;
      }
      if (progress >= 1) {
        state.active = false;
        editionMix.current = state.target;
        autoRotate.current = state.restoreAutoRotate;
      }
    }
    if (controls.current) controls.current.enabled = !state.active;
    if (autoRotate.current && !state.active && !reducedMotion && modeRef.current === "external") {
      if (edition === "viceCity") {
        if (pedalRoot.current) pedalRoot.current.rotation.y += 0.22 * delta;
      } else {
        controls.current?.rotate(SCENE.autoRotateStep * delta * 60, 0, false);
      }
    }
  });

  const partWorld = useCallback((id: PartId): Vec3 | null => {
    const part = partById(id);
    if (modeRef.current === "external") {
      if (part.category === "external") return controlPosition(id as keyof typeof BUILD.controls);
      if (part.category === "socket") return socketPosition(id as "input" | "output" | "dc");
      return null;
    }
    if (part.category === "internal") return boardLocal(part.position);
    const hotspot = INTERIOR_HOTSPOTS.find((item) => item.id === id);
    return hotspot ? openWorld(interiorLocal(hotspot.position)) : null;
  }, []);

  const focus = useCallback((id: PartId) => {
    const target = partWorld(id);
    if (!target || !controls.current) return;
    // distanza di messa a fuoco più ampia, adattata alle proporzioni dello schermo
    const distance = BUILD.camera.focusDistance * 1.45 * Math.pow(THREE.MathUtils.clamp(1.45 / aspectRef.current, 1, 3), 0.75);
    const [x, y, z] = target;
    if (modeRef.current === "external") {
      const normal: Vec3 | null = id === "input" ? [1, 0, 0] : id === "output" ? [-1, 0, 0] : id === "dc" ? [0, 0, -1] : null;
      if (normal) {
        controls.current.setLookAt(x + normal[0] * distance + normal[2] * 18, y + distance * 0.35, z + normal[2] * distance + normal[0] * 18, x, y, z, true);
      } else {
        controls.current.setLookAt(x + distance * 0.55, y + distance * 0.55, z + distance * 0.75, x, y, z, true);
      }
    } else {
      controls.current.setLookAt(x, y + distance * 0.95, z + distance * 0.45, x, y, z, true);
    }
  }, [partWorld]);

  const select = useCallback((id: PartId) => {
    autoRotate.current = false;
    onFirstInteraction();
    if (id === "footswitch") onToggle();
    onSelect(id);
    focus(id);
  }, [focus, onFirstInteraction, onSelect, onToggle]);

  useEffect(() => {
    const stop = () => { autoRotate.current = false; };
    const focusRequested = (event: Event) => {
      autoRotate.current = false;
      focus((event as CustomEvent<PartId>).detail);
    };
    const reset = () => goHome(true);
    const autoRotateRequested = (event: Event) => {
      autoRotate.current = Boolean((event as CustomEvent<boolean>).detail);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onSelect(null);
      onWireGroup(null);
      goHome(true);
    };
    window.addEventListener("pedal3d:interact", stop);
    window.addEventListener("pedal3d:focus", focusRequested);
    window.addEventListener("pedal3d:reset", reset);
    window.addEventListener("pedal3d:autorotate", autoRotateRequested);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pedal3d:interact", stop);
      window.removeEventListener("pedal3d:focus", focusRequested);
      window.removeEventListener("pedal3d:reset", reset);
      window.removeEventListener("pedal3d:autorotate", autoRotateRequested);
      window.removeEventListener("keydown", escape);
    };
  }, [focus, goHome, onSelect, onWireGroup]);

  return (
    <>
      <CameraControls
        ref={controls}
        makeDefault
        smoothTime={smoothTime}
        draggingSmoothTime={smoothTime * 0.5}
        minDistance={SCENE.minDistance * 0.55}
        maxDistance={SCENE.maxDistance}
        minPolarAngle={0.05}
        maxPolarAngle={1.42}
        truckSpeed={0}
        dollyToCursor={false}
      />
      <StudioLights lowPerformance={lowPerformance} />
      <Environment resolution={256} environmentIntensity={LIGHTING.environmentIntensity}>
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, 180, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[260, 260, 1]} />
        <Lightformer form="rect" intensity={0.2} color={COLORS.orangeHover} position={[-220, 70, 40]} rotation={[0, Math.PI / 2, 0]} scale={[180, 90, 1]} />
        <Lightformer form="rect" intensity={0.2} color={COLORS.cyanHover} position={[220, 70, -40]} rotation={[0, -Math.PI / 2, 0]} scale={[180, 90, 1]} />
        <Lightformer form="rect" intensity={0.48} color="#ffffff" position={[0, 50, 240]} scale={[300, 70, 1]} />
        <Lightformer form="rect" intensity={0.34} color="#ffffff" position={[0, 115, 145]} rotation={[0.18, 0, 0]} scale={[280, 34, 1]} />
        <Lightformer form="rect" intensity={0.28} color="#ffffff" position={[235, 70, 35]} rotation={[0, -Math.PI / 2, 0]} scale={[250, 12, 1]} />
      </Environment>

      <LightModeContext.Provider value={lowPerformance}>
      <SelectedPartContext.Provider value={selected}>
      <group ref={pedalRoot} onPointerDown={onFirstInteraction}>
        <Base textures={textures} materials={materials} editionMix={editionMix} mode={mode} hovered={hovered} onSelect={select} onHover={onHover} lowPerformance={lowPerformance} />
        <Shell textures={textures} materials={materials} editionMix={editionMix} mode={mode} active={active} hovered={hovered} onSelect={select} onHover={onHover} lowPerformance={lowPerformance} />
        {WIRES.map((wire, index) => (
          <Wire
            key={`${wire.fromPad}-${wire.toPart}-${index}`}
            wire={wire}
            index={index}
            visible={mode === "connections"}
            dimmed={activeWireGroup !== null && activeWireGroup !== wire.gruppo}
            onSelect={(group) => onWireGroup(group)}
            materials={materials}
          />
        ))}
        {lowPerformance ? <BlobShadow /> : <ContactShadows position={[-30, 0, 0]} opacity={0.38} scale={220} blur={2.4} far={60} resolution={1024} color="#000000" />}
        {!lowPerformance && <ContactShadows position={[0, -0.02, 0]} opacity={edition === "viceCity" ? 0.88 : 0.62} scale={72} blur={1.1} far={28} resolution={512} color="#000000" />}
        <ViceUnderGlow mix={editionMix} />
      </group>
      </SelectedPartContext.Provider>
      </LightModeContext.Provider>

      {!lowPerformance && (
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.25} luminanceThreshold={1.6} luminanceSmoothing={0.05} mipmapBlur />
          <Vignette offset={LIGHTING.vignetteOffset} darkness={LIGHTING.vignetteDarkness} />
          <SMAA />
        </EffectComposer>
      )}
    </>
  );
}

export default function Pedal3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inViewport, setInViewport] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [mode, setMode] = useState<ViewMode>("external");
  const [edition, setEdition] = useState<EditionMode>("original");
  const [active, setActive] = useState(false);
  const [selectedId, setSelectedId] = useState<PartId | null>(null);
  const [hovered, setHovered] = useState<PartId | null>(null);
  const [activeWireGroup, setActiveWireGroup] = useState<WireGroup | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  // Telefoni e tablet partono subito in modalità leggera: niente post-processing, ombre precalcolate, risoluzione contenuta.
  const [lowPerformance, setLowPerformance] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: none), (max-width: 767px)").matches,
  );
  const [onScreen, setOnScreen] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [touchDevice] = useState(() => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches);
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);
  const selected = PARTS.find((part) => part.id === selectedId) ?? null;

  useEffect(() => {
    if (!sectionRef.current || typeof IntersectionObserver === "undefined") {
      setInViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: SCENE.observerRootMargin },
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Fuori schermo il canvas si ferma: lo scroll della pagina resta fluido e il telefono non scalda.
  useEffect(() => {
    if (!sectionRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: "80px" });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [lightbox]);

  const choosePart = useCallback((id: PartId | null) => setSelectedId(id), []);
  const chooseWireGroup = useCallback((group: WireGroup | null) => setActiveWireGroup(group), []);
  const registerInteraction = useCallback(() => {
    setHasInteracted(true);
    setAutoRotate(false);
    window.dispatchEvent(new Event("pedal3d:interact"));
  }, []);
  const toggleAutoRotate = () => {
    const next = !autoRotate;
    setHasInteracted(true);
    setAutoRotate(next);
    window.dispatchEvent(new CustomEvent("pedal3d:autorotate", { detail: next }));
  };
  const resetView = () => {
    setSelectedId(null);
    setActiveWireGroup(null);
    window.dispatchEvent(new Event("pedal3d:reset"));
  };
  const changeMode = (next: ViewMode) => {
    registerInteraction();
    if (next === "connections" && mode === "external") {
      setMode("open");
      window.setTimeout(() => setMode("connections"), SCENE.normalTransitionDuration * 1000);
    } else {
      setMode(next);
    }
    setSelectedId(null);
    setActiveWireGroup(null);
  };

  return (
    <section ref={sectionRef} id="pedale-3d" className="relative isolate scroll-mt-10 overflow-hidden border-t border-white/[0.06] bg-[#000000] px-4 py-20 sm:px-6 sm:py-28">
      <ConfiguratorStyles />
      {/* atmosfera: luce ambrata e turchese molto morbida, grana fine */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 transition-colors duration-[1800ms]" style={{ backgroundColor: "#000000" }}>
        <div className={`s3d-breathe absolute -left-[10%] top-[35%] h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(216,109,29,0.16),transparent_62%)] blur-2xl`} />
        <div className={`s3d-breathe absolute -right-[8%] top-[5%] h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(15,143,149,0.15),transparent_62%)] blur-2xl [animation-delay:-2.2s]`} />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-[1360px]">
        <header className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-[#0F8F95]">
              <span className="h-px w-8 bg-[#0F8F95]/70" />
              {TEXT.sectionLabel}
            </p>
            <h2 className="mt-4 text-3xl font-black uppercase tracking-[0.1em] text-[#D86D1D] sm:text-4xl md:text-5xl">{TEXT.sectionTitle}</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-zinc-400 md:pb-1 md:text-right">{TEXT.sectionSubtitle}</p>
        </header>

        <div className="relative overflow-hidden rounded-[28px] border border-white/[0.07] bg-[#0a0b0c] shadow-[0_50px_140px_-50px_rgba(0,0,0,1),inset_0_1px_0_rgba(255,255,255,0.04)] lg:grid lg:grid-cols-[minmax(0,1fr)_350px]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-[#D86D1D]/0 via-[#D86D1D]/40 to-[#0F8F95]/0" />

          {/* palco 3D */}
          <div
            className="relative h-[62vh] min-h-[440px] max-h-[640px] overflow-hidden lg:h-[min(78vh,760px)] lg:max-h-none lg:min-h-[600px]"
            onPointerDown={registerInteraction}
            aria-label={TEXT.interactiveCanvas}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className={`absolute inset-0 ${edition === "viceCity" ? "bg-[linear-gradient(to_bottom,rgba(0,0,0,0.12),transparent_35%,rgba(0,0,0,0.34))]" : "bg-[radial-gradient(ellipse_70%_60%_at_50%_42%,rgba(36,40,44,0.75),rgba(10,11,12,0)_70%)]"}`} />
              {edition === "viceCity" ? (
                <div className="absolute bottom-[9%] left-1/2 h-20 w-[62%] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.96),rgba(0,0,0,0.62)_38%,transparent_72%)] blur-md" />
              ) : (
                <div className="absolute bottom-[8%] left-1/2 h-24 w-[70%] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(216,109,29,0.10),rgba(15,143,149,0.06)_45%,transparent_70%)] blur-xl" />
              )}
              {edition !== "viceCity" && <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_70%,rgba(0,0,0,0.55))]" />}
            </div>

            <StageLoader visible={!sceneReady} />

            {inViewport && (
              <Canvas
                className="!absolute inset-0"
                frameloop={onScreen ? "always" : "never"}
                dpr={lowPerformance ? SCENE.dprLow : SCENE.dpr}
                shadows={!lowPerformance}
                camera={{ position: BUILD.camera.closedPosition, fov: 34, near: 1, far: 2000 }}
                gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, powerPreference: "high-performance" }}
                onCreated={({ gl }) => {
                  gl.toneMappingExposure = 0.95;
                  setSceneReady(true);
                }}
                fallback={<WebGLFallback onSelect={choosePart} />}
                aria-label={TEXT.canvasLabel}
                onPointerMissed={() => {
                  choosePart(null);
                  chooseWireGroup(null);
                  window.dispatchEvent(new Event("pedal3d:reset"));
                }}
              >
                <PerformanceMonitor onDecline={() => setLowPerformance(true)}>
                  <Suspense fallback={null}>
                    <PedalScene
                      mode={mode}
                      edition={edition}
                      selected={selectedId}
                      active={active}
                      onToggle={() => setActive((value) => !value)}
                      onSelect={choosePart}
                      onHover={setHovered}
                      hovered={hovered}
                      activeWireGroup={activeWireGroup}
                      onWireGroup={chooseWireGroup}
                      onFirstInteraction={registerInteraction}
                      reducedMotion={reducedMotion}
                      lowPerformance={lowPerformance}
                    />
                  </Suspense>
                </PerformanceMonitor>
              </Canvas>
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center px-3 pt-5 sm:px-4">
              <div className="pointer-events-auto w-full max-w-[560px]">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1"><ModeSwitch mode={mode} onChange={changeMode} /></div>
                  <EditionSwitch edition={edition} onChange={setEdition} />
                </div>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 p-5">
              <div className="pointer-events-auto">
                <StageControls autoRotate={autoRotate && mode === "external"} onToggleAutoRotate={toggleAutoRotate} onReset={resetView} />
              </div>
              <p className={`hidden max-w-[320px] text-right text-[10px] uppercase tracking-[0.2em] text-zinc-500 transition-opacity duration-700 sm:block ${hasInteracted ? "opacity-0" : "opacity-100"}`}>
                {touchDevice ? TEXT.hintTouch : TEXT.hintDesktop}
              </p>
            </div>
            <span className="sr-only" aria-live="polite">{active ? TEXT.ledOn : TEXT.ledOff}</span>
          </div>

          {/* pannello informativo */}
          <aside
            aria-label={TEXT.components}
            className="relative border-t border-white/[0.06] bg-[#171A1D]/55 lg:h-auto lg:backdrop-blur-xl lg:max-h-[min(78vh,760px)] lg:min-h-[600px] lg:border-l lg:border-t-0"
          >
            <InfoPanel
              selected={selected}
              mode={mode}
              active={active}
              onSelect={(id) => {
                registerInteraction();
                setSelectedId(id);
                window.dispatchEvent(new CustomEvent("pedal3d:focus", { detail: id }));
              }}
              activeWireGroup={activeWireGroup}
              onWireGroup={setActiveWireGroup}
              onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
            />
          </aside>
        </div>
      </div>

      {lightbox && <Lightbox src={lightbox.src} caption={lightbox.caption} onClose={() => setLightbox(null)} />}
    </section>
  );
}
