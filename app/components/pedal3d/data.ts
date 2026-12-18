export const PEDAL = {
  width: 60,
  depth: 112,
  height: 31,
  lidThickness: 3,
  bottomThickness: 2.5,
  wallThickness: 2.5,
  boardWidth: 33,
  boardDepth: 46,
  boardThickness: 1.6,
  boardLift: 5,
  cornerRadius: 4,
} as const;

export const COLORS = {
  graphite: "#171A1D",
  background: "#000000",
  shell: "#b9bcbf",
  shellLight: "#c2bbb0",
  metal: "#c8c8c3",
  darkMetal: "#434442",
  black: "#101112",
  olive: "#6e7350",
  orange: "#d86d1d",
  orangeActive: "#f07b21",
  orangeHover: "#ff9a3d",
  cyan: "#0f8f95",
  cyanActive: "#20c7ca",
  cyanHover: "#73f4f5",
  led: "#ff2020",
  ledGlow: "#ff2626",
  wireBlue: "#2476e8",
  wireGreen: "#2e9b55",
  wireGround: "#2a2a2a",
  wireRed: "#df332f",
  copper: "#b87333",
  transistor: "#15191a",
  resistor: "#d7c6a1",
  capacitor: "#475e49",
  ambient: "#c7d1d1",
  warmLight: "#ffe0bd",
  mainLight: "#fff3e6",
  transistorHighlight: "#252a29",
  filmCapacitor: "#d6b568",
  battery: "#bd2522",
  diode: "#c3a75c",
  transistorBlock: "#272a25",
  batteryBlock: "#171a18",
  innerJack: "#434442",
  innerJackContact: "#b87333",
  componentSurface: "#252a29",
  softBackground: "#191b18",
  shadow: "#000000",
} as const;

export const MATERIALS = {
  bodyMetalness: 0.9,
  bodyRoughness: 0.42,
  lidMetalness: 0.9,
  lidRoughness: 0.42,
  potNutMetalness: 0.92,
  potNutRoughness: 0.24,
  potMetalness: 0.86,
  potRoughness: 0.3,
  clearcoat: 0.12,
  componentEmissive: 0.45,
  wireMetalness: 0.34,
  wireRoughness: 0.28,
  proceduralNoiseSize: 64,
  proceduralNoiseBump: 0.035,
  photoRoughness: 0.6,
  boardRoughness: 0.6,
} as const;

export const MODEL = {
  wallHeight: PEDAL.height - PEDAL.lidThickness,
  wallCenterY: (PEDAL.height - PEDAL.lidThickness) / 2,
  baseWallHeight: PEDAL.height / 2 - PEDAL.bottomThickness,
  baseWallCenterY: PEDAL.bottomThickness + (PEDAL.height / 2 - PEDAL.bottomThickness) / 2,
  floorCenterY: PEDAL.bottomThickness / 2,
  floorColor: "#999c9f",
  cavityColor: "#8e9295",
  outsideSideY: PEDAL.height / 2,
  outsideSideHeight: PEDAL.height,
  outsideSidePlaneOffset: 0.25,
  topPlaneY: PEDAL.height + 0.25,
  innerPlaneY: -(PEDAL.lidThickness / 2 + 0.25),
  lidPivot: [-PEDAL.width / 2, PEDAL.height - PEDAL.lidThickness / 2, 0] as [number, number, number],
  lidOpenPositionY: PEDAL.bottomThickness + PEDAL.lidThickness / 2,
  lidOpenCenterX: -PEDAL.width,
  lidWallHeight: PEDAL.height / 2 - PEDAL.lidThickness,
  lidWallCenterY: -PEDAL.height / 4,
  photoLayerOffset: 0.25,
  faceHotspotSize: [8, 0.8, 8] as [number, number, number],
  sideHotspotSize: [20, 20] as [number, number],
  hotspotDepth: 0.8,
  sideHotspotY: PEDAL.height * (1 - 0.46),
  dcHotspotX: PEDAL.width * 0.48 - PEDAL.width / 2,
  dcHotspotY: PEDAL.height * (1 - 0.55),
  portHotspotRadius: 8,
  photoPolygonOffsetFactor: -2,
  photoPolygonOffsetUnits: -2,
  boardSpacerHeight: 5,
  boardSpacerRadius: 1.7,
  boardSpacerInsetX: 4,
  boardSpacerInsetZ: 5,
  boardY: PEDAL.bottomThickness + PEDAL.boardLift + PEDAL.boardThickness / 2,
  boardPhotoY: PEDAL.bottomThickness + PEDAL.boardLift + PEDAL.boardThickness + 0.25,
  boardSpacerPositions: [
    [-PEDAL.boardWidth / 2 + 4, PEDAL.bottomThickness + PEDAL.boardLift / 2, -PEDAL.boardDepth / 2 + 5],
    [PEDAL.boardWidth / 2 - 4, PEDAL.bottomThickness + PEDAL.boardLift / 2, -PEDAL.boardDepth / 2 + 5],
    [-PEDAL.boardWidth / 2 + 4, PEDAL.bottomThickness + PEDAL.boardLift / 2, PEDAL.boardDepth / 2 - 5],
    [PEDAL.boardWidth / 2 - 4, PEDAL.bottomThickness + PEDAL.boardLift / 2, PEDAL.boardDepth / 2 - 5],
  ] as [number, number, number][],
  boardSpacerSegments: 12,
  boardFrameMargin: 1.5,
  insideWallThickness: PEDAL.wallThickness,
  lidOpenPosition: [-PEDAL.width, PEDAL.bottomThickness + PEDAL.lidThickness / 2, 0] as [number, number, number],
  outerLabelOffset: 8,
  innerLabelOffset: 7,
  sideInputHotspot: [PEDAL.width / 2 + 0.25, PEDAL.height * (1 - 0.46), (0.5 - 0.53) * PEDAL.depth] as [number, number, number],
  sideOutputHotspot: [-PEDAL.width / 2 - 0.25, PEDAL.height * (1 - 0.46), (0.5 - 0.53) * PEDAL.depth] as [number, number, number],
  sideDcHotspot: [(0.48 - 0.5) * PEDAL.width, PEDAL.height * (1 - 0.55), -PEDAL.depth / 2 - 0.25] as [number, number, number],
  sideHotspotBoxInput: [0.8, 10, 10] as [number, number, number],
  sideHotspotBoxDc: [10, 10, 0.8] as [number, number, number],
  insideImageY: PEDAL.bottomThickness + PEDAL.lidThickness + 0.25,
  insideWallInset: PEDAL.wallThickness / 2,
  sidePlaneWidth: PEDAL.depth,
  shortSidePlaneWidth: PEDAL.width,
  roundness: PEDAL.cornerRadius,
  smoothness: 5,
  faceHotspotRadius: 5.5,
  textureAnisotropy: 16,
  shadowScale: 110,
  halfTurn: Math.PI,
  quarterTurn: Math.PI / 2,
  cameraNear: 1,
  cameraFar: 1200,
  cameraFov: 36,
  lidDamping: 0.28,
  hotspotPulse: 1.05,
  wireMaxHeight: 12,
  wireCurveSamples: 64,
  wireRadius: 0.7,
  sideTextureCrop: { left: 0, right: 1, top: 0, bottom: 1 },
} as const;

export const LIGHTING = {
  ambientIntensity: 0.52,
  keyPosition: [-120, 180, 90] as [number, number, number],
  keyIntensity: 2.6,
  rimPosition: [120, 95, -120] as [number, number, number],
  rimIntensity: 0.5,
  rimDistance: 480,
  frontPosition: [0, 100, 140] as [number, number, number],
  frontIntensity: 0.5,
  frontDistance: 350,
  environmentIntensity: 0.28,
  orangeLightformerIntensity: 0.6,
  cyanLightformerIntensity: 0.6,
  bloomIntensity: 0.42,
  bloomThreshold: 0.82,
  bloomSmoothing: 0.18,
  vignetteOffset: 0.24,
  vignetteDarkness: 0.58,
} as const;

export const VICE_CITY = {
  palette: {
    skyTop: "#17103d",
    skyMid: "#7d236f",
    horizon: "#f06a57",
    sun: "#ffbd70",
    city: "#221735",
    cityLight: "#ef4e9f",
    palm: "#52206f",
    palmLight: "#d52c9a",
    floor: "#100d1c",
    magenta: "#ef32a5",
    violet: "#8856ff",
  },
  transitionSeconds: 2.8,
  environmentSwitchAt: 0.56,
  skyRadius: 900,
  cityRadii: [250, 345] as [number, number],
  cityBuildingCount: 48,
  palmRadius: 116,
  titleDelayMs: 980,
  /* Scocca della Special Edition: nero satinato su lati e fondo, grafica bianco/nero sul coperchio. */
  shellColor: "#141416",
  decalSrc: "/pedale/vice-city-top.jpg",
} as const;

export const TEXTURES = {
  lid: {
    src: "/pedale/top.png",
    crop: { left: 0.14, right: 0.86, top: 0.07, bottom: 0.9 },
    anisotropy: 16,
    rotation: 0,
  },
  board: {
    src: "/pedale/pcb.png",
    crop: { left: 0.046, right: 0.957, top: 0.031, bottom: 0.959 },
    anisotropy: 16,
    rotation: Math.PI / 2,
  },
  inside: {
    src: "/pedale/interno.png",
    crop: { left: 0.068, right: 0.928, top: 0.013, bottom: 0.99 },
    anisotropy: 16,
    rotation: Math.PI,
  },
  internalImage: "/pedale/interno.png",
  wiringImage: "/pedale/cablaggio.png",
} as const;

export const SCENE = {
  initialCamera: [118, 101, 164] as [number, number, number],
  initialTarget: [0, 14, 0] as [number, number, number],
  openedCamera: [-30, 245, 24] as [number, number, number],
  openedTarget: [-30, 3, 0] as [number, number, number],
  minDistance: 102,
  maxDistance: 330,
  minPolarAngle: 0.24,
  maxPolarAngle: 1.48,
  smoothTime: 0.35,
  autoRotateSpeed: 0.4,
  autoRotateStep: 0.0007,
  reducedMotionDuration: 0.18,
  normalTransitionDuration: 1.2,
  lidOpenAngle: Math.PI,
  lidOpenRotation: Math.PI,
  switchTravel: 1,
  hoverEmission: 0.75,
  componentFocusDistance: 85,
  componentFocusHeight: 42,
  dpr: [1, 2] as [number, number],
  dprLow: [1, 1.25] as [number, number],
  canvasDesktopHeight: 620,
  canvasMobileHeight: 460,
  observerRootMargin: "200px",
  wireRadius: 0.7,
  wireSegments: 64,
  wireRadialSegments: 6,
  wireDrawDuration: 0.6,
  wireStagger: 0.08,
  wireLift: 2.5,
  shadowBlur: 3,
  shadowOpacity: 0.38,
} as const;

export const TEXT = {
  groupControls: "Comandi",
  groupSockets: "Prese",
  groupInside: "Nella scatola",
  groupBoard: "Sulla piastra",
  groupWires: "Gruppi di collegamento",
  resetView: "Reimposta vista",
  autoRotateOn: "Ferma la rotazione",
  autoRotateOff: "Avvia la rotazione",
  loading: "Preparazione del modello",
  hintDesktop: "Trascina per ruotare · Scorri per lo zoom · Tocca un punto luminoso",
  hintTouch: "Trascina per ruotare · Tocca un punto luminoso",
  statusLabel: "Stato",
  wiresCount: "collegamenti",
  modeExteriorTitle: "Scopri ogni controllo",
  modeExteriorText: "Tocca i punti luminosi sul pedale o scegli un componente dall’elenco.",
  modeInteriorTitle: "Un circuito da vicino",
  modeInteriorText: "La scatola aperta a sinistra, la piastra Der Bender Mk3 a destra. Ogni componente è esplorabile.",
  modeConnectionsTitle: "Il percorso del circuito",
  modeConnectionsText: "Seleziona un gruppo per seguirne i fili tra la piastra e i componenti.",
  sectionLabel: "Esplora il pedale",
  sectionTitle: "Dentro il Saturpedal",
  sectionSubtitle: "Ruota, tocca, apri. Ogni dettaglio del circuito, da vicino.",
  exterior: "Esterno",
  open: "Interno",
  connections: "Collegamenti",
  initialHint: "Trascina per ruotare · Tocca un componente",
  close: "Chiudi",
  components: "Componenti",
  internalView: "Vista interna",
  wiringCaption: "Schema di cablaggio (Musikding)",
  outerCategory: "Controllo esterno",
  connectionCategory: "Connessione",
  innerCategory: "Circuito interno",
  initialPanelTitle: "Scopri ogni controllo",
  initialPanelSpec: "Costruito a mano, in piccoli lotti",
  initialPanelDescription: "Seleziona un componente sul modello o dall’elenco per esplorarne la funzione.",
  openPanelTitle: "Un circuito da vicino",
  connectionPanelTitle: "Il percorso del circuito",
  connectionPanelDescription: "Seleziona un gruppo per seguirne i collegamenti sulla piastra.",
  productLabel: "Saturpedal · Fuzz analogico",
  interactiveCanvas: "Modello 3D del Saturpedal, ruotabile e interattivo",
  sectionFallbackAlt: "Vista dall’alto del Saturpedal",
  panelCategoryList: "Elenco dei componenti",
  labelExternal: "Comandi esterni",
  labelSockets: "Prese e connessioni",
  labelInternal: "Componenti interni",
  signalPathDescription: "Percorso del segnale audio.",
  potentiometerDescription: "Collega il potenziometro al circuito.",
  groundDescription: "Massa comune del circuito.",
  powerDescription: "Alimentazione 9V, circuito a massa positiva.",
  fallbackAlt: "Vista dall’alto del Saturpedal",
  panelListLabel: "Elenco dei componenti",
  canvasLabel: "Modello 3D del Saturpedal, ruotabile e interattivo",
  sectionLoading: "Preparazione della vista interattiva del Saturpedal",
  externalLabel: "Controlli esterni",
  portLabel: "Prese",
  internalLabel: "Componenti interni",
  activeCategory: "Effetto attivo",
  bypassCategory: "Effetto bypass",
  closeDialog: "Chiudi",
  cameraControls: "Modalità del modello",
  lightboxCaptionInternal: "Vista interna",
  componentChoicePrompt: "Seleziona un componente sul modello o dall’elenco per esplorarne la funzione.",
  boardCircuitTitle: "Il percorso del circuito",
  boardCircuitPrompt: "Seleziona un gruppo per seguirne i collegamenti sulla piastra.",
  selectedExternal: "Controllo esterno",
  selectedSocket: "Connessione",
  selectedInternal: "Circuito interno",
  defaultProductName: "Saturpedal · Fuzz analogico",
  wireGroupTitle: "Legenda collegamenti",
  webglFallback: "La vista 3D non è disponibile su questo dispositivo.",
  listFallback: "Esplora i componenti del Saturpedal",
  ledOn: "Effetto attivo",
  ledOff: "Effetto bypass",
  connectionLegend: "Legenda collegamenti",
} as const;


/* Geometria del pedale reale (mm) e mappatura delle foto. */
export const BUILD = {
  width: 60,
  depth: 112,
  height: 31,
  plate: 2.5,
  wall: 2.5,
  baseHeight: 3,
  cornerRadius: 3.5,
  pcb: { width: 46, depth: 33, thickness: 1.6, lift: 5, centerZ: -24, standoffRadius: 1.6, standoffInset: 3.2 },
  crops: {
    top: { left: 0.142, right: 0.853, top: 0.068, bottom: 0.902 },
    inside: { left: 0.068, right: 0.927, top: 0.016, bottom: 0.984 },
    pcb: { left: 0.044, right: 0.957, top: 0.028, bottom: 0.96 },
    side: { left: 0, right: 1, top: 0, bottom: 1 },
  },
  insideWallInPhoto: 5.4,
  controls: {
    level: [0.25, 0.125],
    gain: [0.747, 0.125],
    tone: [0.504, 0.42],
    led: [0.504, 0.677],
    footswitch: [0.497, 0.854],
  } as Record<"level" | "gain" | "tone" | "led" | "footswitch", [number, number]>,
  knob: { shaftRadius: 3.1, shaftHeight: 8.5, nutRadius: 5.2, nutHeight: 2 },
  footswitch: { nutRadius: 7.4, nutHeight: 2.4, collarRadius: 6.2, collarHeight: 3.5, buttonRadius: 5.2, buttonHeight: 5.5, travel: 1 },
  led: { bezelRadius: 3.6, bezelHeight: 1.8, lensRadius: 2.3 },
  jack: { inputU: 0.335, outputU: 0.665, v: 0.49 },
  dcJack: { u: 0.5, v: 0.54 },
  open: { gap: 6, restLift: 10.5, arc: 18, duration: 1.2 },
  wire: { radius: 0.75, maxLift: 12, drawDuration: 0.6, stagger: 0.08 },
  camera: {
    closedPosition: [76, 65, 124] as [number, number, number],
    closedTarget: [0, 13, 0] as [number, number, number],
    openPosition: [-33, 250, 112] as [number, number, number],
    openTarget: [-33, 4, 0] as [number, number, number],
    focusDistance: 70,
  },
} as const;


/* Componenti in rilievo. Coordinate in pixel sulle foto (interno 1024×1536, piastra 1536×1024), misure in mm. */
export type Relief =
  | { kind: "cylinder"; at: [number, number]; radiusPx: number; height: number; side: string; part?: "pot" | "led" | "transistor" | "electrolytic" | "diode" }
  | { kind: "box"; at: [number, number]; sizePx: [number, number]; height: number; side: string; part?: "lugs" | "jack" | "dc" | "switch" | "film" }
  | { kind: "axial"; at: [number, number]; lengthPx: number; axis: "x" | "z"; radius: number; part?: "resistor" | "diodeGlass" | "diodeBlack" };

export const INTERIOR_RELIEF: Relief[] = [
  { kind: "cylinder", at: [300, 295], radiusPx: 118, height: 7.5, side: "#c9cbcd", part: "pot" },
  { kind: "cylinder", at: [720, 300], radiusPx: 118, height: 7.5, side: "#c9cbcd", part: "pot" },
  { kind: "cylinder", at: [510, 650], radiusPx: 125, height: 7.5, side: "#c9cbcd", part: "pot" },
  { kind: "box", at: [300, 465], sizePx: [200, 90], height: 4, side: "#b8822f", part: "lugs" },
  { kind: "box", at: [720, 470], sizePx: [200, 90], height: 4, side: "#b8822f", part: "lugs" },
  { kind: "box", at: [510, 815], sizePx: [200, 90], height: 4, side: "#b8822f", part: "lugs" },
  { kind: "box", at: [250, 1000], sizePx: [260, 200], height: 9, side: "#b9bcbe", part: "jack" },
  { kind: "box", at: [780, 1000], sizePx: [260, 200], height: 9, side: "#b9bcbe", part: "jack" },
  { kind: "cylinder", at: [510, 1010], radiusPx: 70, height: 6, side: "#cfd1d2", part: "led" },
  { kind: "box", at: [510, 80], sizePx: [140, 110], height: 10, side: "#141414", part: "dc" },
  { kind: "box", at: [515, 1265], sizePx: [220, 210], height: 12, side: "#b3131a", part: "switch" },
];

export const BOARD_RELIEF: Relief[] = [
  { kind: "cylinder", at: [670, 525], radiusPx: 92, height: 6, side: "#c7c9ca", part: "transistor" },
  { kind: "cylinder", at: [860, 595], radiusPx: 92, height: 6, side: "#c7c9ca", part: "transistor" },
  { kind: "cylinder", at: [1125, 605], radiusPx: 92, height: 6, side: "#c7c9ca", part: "transistor" },
  { kind: "cylinder", at: [360, 330], radiusPx: 125, height: 11, side: "#1a1a1c", part: "electrolytic" },
  { kind: "cylinder", at: [410, 750], radiusPx: 95, height: 7, side: "#1b2a6b", part: "electrolytic" },
  { kind: "box", at: [968, 375], sizePx: [100, 215], height: 6.5, side: "#e5c22e", part: "film" },
  { kind: "box", at: [195, 545], sizePx: [200, 80], height: 6.5, side: "#e5c22e", part: "film" },
  { kind: "box", at: [1285, 540], sizePx: [160, 85], height: 6.5, side: "#e5c22e", part: "film" },
  { kind: "box", at: [1410, 630], sizePx: [90, 175], height: 6.5, side: "#e5c22e", part: "film" },
  { kind: "cylinder", at: [710, 320], radiusPx: 30, height: 4, side: "#c1502a", part: "diode" },
  { kind: "axial", at: [185, 335], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [575, 380], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [805, 335], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [1340, 340], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [1410, 340], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [130, 750], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [205, 750], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [275, 750], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [1290, 770], lengthPx: 240, axis: "z", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [1020, 220], lengthPx: 280, axis: "x", radius: 1.15, part: "resistor" },
  { kind: "axial", at: [535, 212], lengthPx: 280, axis: "x", radius: 1.25, part: "diodeBlack" },
  { kind: "axial", at: [1252, 240], lengthPx: 240, axis: "z", radius: 1.1, part: "diodeGlass" },
];

export type PartCategory = "external" | "socket" | "internal";
export type PartId =
  | "level"
  | "gain"
  | "tone"
  | "led"
  | "footswitch"
  | "input"
  | "output"
  | "dc"
  | "q1"
  | "q2"
  | "q3"
  | "d1"
  | "d2"
  | "c2"
  | "c4"
  | "filmCaps"
  | "resistors"
  | "pads";

export type PedalPart = {
  id: PartId;
  label: string;
  spec: string;
  category: PartCategory;
  description: string;
  position: [number, number];
};

export const PARTS: PedalPart[] = [
  { id: "level", label: "LEVEL", spec: "A100K · logaritmico", category: "external", description: "Regola il volume d’uscita dell’effetto. Il controllo logaritmico rende naturale la corsa del livello.", position: [0.25, 0.14] },
  { id: "gain", label: "GAIN", spec: "B250K · lineare", category: "external", description: "Quantità di fuzz, da una grana leggera a un muro di saturazione.", position: [0.75, 0.14] },
  { id: "tone", label: "TONE", spec: "B100K · lineare", category: "external", description: "Bilancia bassi e alti, da un suono scuro e morbido a una voce più tagliente.", position: [0.5, 0.38] },
  { id: "led", label: "LED", spec: "stato effetto", category: "external", description: "Si illumina quando il circuito è attivo e si spegne in modalità true bypass.", position: [0.5, 0.62] },
  { id: "footswitch", label: "FOOTSWITCH", spec: "3PDT · true bypass", category: "external", description: "Attiva o disattiva l’effetto. A pedale spento il segnale passa pulito.", position: [0.5, 0.85] },
  { id: "input", label: "INPUT", spec: "jack · ingresso", category: "socket", description: "Qui entra la chitarra. Inserire il cavo attiva anche l’alimentazione a batteria: scollegalo quando non suoni.", position: [1, 0.62] },
  { id: "output", label: "OUTPUT", spec: "jack · uscita", category: "socket", description: "Verso l’amplificatore o il pedale successivo nella catena.", position: [0, 0.62] },
  { id: "dc", label: "DC 9V", spec: "massa positiva", category: "socket", description: "Circuito a massa positiva. Usa solo una batteria 9V o un’uscita isolata dedicata, mai una daisy chain.", position: [0.5, 0] },
  { id: "q1", label: "Q1", spec: "germanio · stadio 1", category: "internal", description: "Primo transistor al germanio: avvia la catena di amplificazione e introduce la risposta dinamica del fuzz.", position: [0.436, 0.513] },
  { id: "q2", label: "Q2", spec: "germanio · stadio 2", category: "internal", description: "Secondo stadio al germanio: aumenta il guadagno e aggiunge armoniche alla saturazione.", position: [0.56, 0.581] },
  { id: "q3", label: "Q3", spec: "germanio · stadio 3", category: "internal", description: "Terzo transistor al germanio, il cuore della compressione e della grana del circuito.", position: [0.732, 0.591] },
  { id: "d1", label: "D1", spec: "diodo al germanio", category: "internal", description: "Diodo al germanio che contribuisce alla risposta e alla caratteristica di saturazione del circuito.", position: [0.815, 0.234] },
  { id: "d2", label: "D2", spec: "1N4001 · protezione", category: "internal", description: "Diodo 1N4001 che protegge il circuito dall’inversione di polarità dell’alimentazione.", position: [0.348, 0.205] },
  { id: "c2", label: "C2", spec: "100 µF · elettrolitico", category: "internal", description: "Condensatore elettrolitico che filtra l’alimentazione del circuito.", position: [0.234, 0.322] },
  { id: "c4", label: "C4", spec: "4,7 µF · elettrolitico", category: "internal", description: "Condensatore elettrolitico del percorso di alimentazione e segnale.", position: [0.267, 0.732] },
  { id: "filmCaps", label: "CONDENSATORI A FILM", spec: "risposta in frequenza", category: "internal", description: "Determinano la risposta in frequenza fra gli stadi di amplificazione.", position: [0.63, 0.366] },
  { id: "resistors", label: "RESISTENZE", spec: "guadagno · bias", category: "internal", description: "Fissano guadagno e polarizzazione dei transistor al germanio.", position: [0.124, 0.732] },
  { id: "pads", label: "PIAZZOLE", spec: "punti di collegamento", category: "internal", description: "Punti di collegamento verso jack, potenziometri, LED e alimentazione.", position: [0.396, 0.09] },
];

export const INTERIOR_HOTSPOTS: { id: PartId; position: [number, number] }[] = [
  { id: "dc", position: [0.498, 0.052] },
  { id: "gain", position: [0.293, 0.192] },
  { id: "level", position: [0.703, 0.195] },
  { id: "tone", position: [0.498, 0.423] },
  { id: "input", position: [0.195, 0.648] },
  { id: "led", position: [0.498, 0.658] },
  { id: "output", position: [0.81, 0.648] },
  { id: "footswitch", position: [0.498, 0.824] },
];

export type WireGroup = "segnale" | "potenziometri" | "massa" | "alimentazione";
export type WireConnection = {
  da: string;
  a: string;
  colore: string;
  gruppo: WireGroup;
  descrizione: string;
  fromPad: string;
  toPart: PartId;
};

export const WIRE_GROUPS: { id: WireGroup; label: string; color: string; description: string }[] = [
  { id: "segnale", label: "Segnale", color: "#2476e8", description: "Percorso del segnale audio." },
  { id: "potenziometri", label: "Potenziometri", color: "#2e9b55", description: "Collega i potenziometri al circuito." },
  { id: "massa", label: "Massa", color: "#6c6c6c", description: "Massa comune del circuito." },
  { id: "alimentazione", label: "Alimentazione", color: "#df332f", description: "Alimentazione 9V, circuito a massa positiva." },
];

export const BOARD_PADS = [
  { id: "IN", position: [0.094, 0.132] as [number, number] },
  { id: "LED", position: [0.166, 0.132] as [number, number] },
  { id: "-9V", position: [0.249, 0.132] as [number, number] },
  { id: "GND", position: [0.396, 0.132] as [number, number] },
  { id: "V1", position: [0.527, 0.132] as [number, number] },
  { id: "G1/2", position: [0.615, 0.132] as [number, number] },
  { id: "G3", position: [0.723, 0.132] as [number, number] },
  { id: "T1", position: [0.915, 0.747] as [number, number] },
  { id: "T3", position: [0.915, 0.859] as [number, number] },
];

const signal = "Percorso del segnale audio.";
const pots = "Collega il potenziometro al circuito.";
const ground = "Massa comune del circuito.";
const power = "Alimentazione 9V, circuito a massa positiva.";

export const WIRES: WireConnection[] = [
  { da: "IN", a: "INPUT", colore: COLORS.wireBlue, gruppo: "segnale", descrizione: signal, fromPad: "IN", toPart: "input" },
  { da: "LED", a: "LED", colore: COLORS.wireBlue, gruppo: "segnale", descrizione: signal, fromPad: "LED", toPart: "led" },
  { da: "V1", a: "LEVEL", colore: COLORS.wireGreen, gruppo: "potenziometri", descrizione: pots, fromPad: "V1", toPart: "level" },
  { da: "G1/2", a: "GAIN", colore: COLORS.wireGreen, gruppo: "potenziometri", descrizione: pots, fromPad: "G1/2", toPart: "gain" },
  { da: "G3", a: "GAIN", colore: COLORS.wireGreen, gruppo: "potenziometri", descrizione: pots, fromPad: "G3", toPart: "gain" },
  { da: "T1", a: "TONE", colore: COLORS.wireGreen, gruppo: "potenziometri", descrizione: pots, fromPad: "T1", toPart: "tone" },
  { da: "T3", a: "TONE", colore: COLORS.wireGreen, gruppo: "potenziometri", descrizione: pots, fromPad: "T3", toPart: "tone" },
  { da: "GND", a: "INPUT", colore: COLORS.wireGround, gruppo: "massa", descrizione: ground, fromPad: "GND", toPart: "input" },
  { da: "GND", a: "OUTPUT", colore: COLORS.wireGround, gruppo: "massa", descrizione: ground, fromPad: "GND", toPart: "output" },
  { da: "GND", a: "DC 9V", colore: COLORS.wireGround, gruppo: "massa", descrizione: ground, fromPad: "GND", toPart: "dc" },
  { da: "-9V", a: "DC 9V", colore: COLORS.wireRed, gruppo: "alimentazione", descrizione: power, fromPad: "-9V", toPart: "dc" },
  { da: "LED", a: "FOOTSWITCH", colore: COLORS.wireRed, gruppo: "alimentazione", descrizione: power, fromPad: "LED", toPart: "footswitch" },
];

export const UI = {
  labelFadeMs: 250,
  panelFadeMs: 200,
  activeIndicatorMs: 300,
  mobileBreakpoint: 768,
  componentLabelOffset: 9,
  knobLabelOffset: 13,
  sectionPadding: "px-5 py-20 sm:px-6 sm:py-24",
  annotationDistance: 112,
  boardAnnotationDistance: 95,
  annotationFontSize: 10,
  boardAnnotationFontSize: 9,
  imageReadyOpacity: 0.7,
  lightboxOpacity: 0.9,
} as const;
