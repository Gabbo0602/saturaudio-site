"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { VICE_CITY } from "./data";

const ignoreRaycast = () => {};
const smooth = (value: number) => value * value * (3 - 2 * value);

function makeFacadeTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#21172f";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#382047";
  context.fillRect(8, 8, 112, 240);
  for (let y = 16; y < 238; y += 18) {
    for (let x = 15; x < 118; x += 16) {
      const lit = (x * 7 + y * 11) % 9;
      if (lit < 5) {
        context.fillStyle = lit === 0 ? "#ffb36b" : lit === 1 ? "#ec4d9d" : "#8e83bf";
        context.globalAlpha = lit === 1 ? 0.9 : 0.68;
        context.fillRect(x, y, 5, 9 + (lit % 3));
      }
    }
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function makeSkyMaterial() {
  const color = (value: string) => new THREE.Color(value);
  return new THREE.ShaderMaterial({
    uniforms: {
      uMix: { value: 0 },
      uTop: { value: color(VICE_CITY.palette.skyTop) },
      uMid: { value: color(VICE_CITY.palette.skyMid) },
      uHorizon: { value: color(VICE_CITY.palette.horizon) },
      uSun: { value: color(VICE_CITY.palette.sun) },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vDirection = normalize(worldPosition.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform float uMix;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSun;
      varying vec3 vDirection;
      void main() {
        float h = clamp(vDirection.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 lowerSky = mix(uHorizon, uMid, smoothstep(0.02, 0.54, h));
        vec3 sky = mix(lowerSky, uTop, smoothstep(0.48, 0.98, h));
        float glow = pow(max(0.0, 1.0 - abs(h - 0.52) * 5.2), 3.0);
        sky += uHorizon * glow * 0.16;
        float sun = pow(max(dot(normalize(vDirection), normalize(vec3(0.0, 0.16, -1.0))), 0.0), 180.0);
        sky = mix(sky, uSun, sun * 0.92);
        gl_FragColor = vec4(sky, uMix * 0.98);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: true,
  });
}

function makeStarGeometry() {
  const positions: number[] = [];
  const count = 110;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 1.72;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = goldenAngle * i;
    positions.push(Math.cos(angle) * radius * VICE_CITY.skyRadius, y * VICE_CITY.skyRadius, Math.sin(angle) * radius * VICE_CITY.skyRadius);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function makeCityInstances(radius: number, row: number) {
  const count = VICE_CITY.cityBuildingCount;
  const matrix = new THREE.Object3D();
  const colors = ["#301c46", "#39234e", "#2c234d", "#43234a", "#342043"];
  let seed = 113 + row * 941;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const instances: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (row ? 0.055 : 0);
    const width = 12 + random() * 20;
    const depth = 14 + random() * 14;
    const height = 28 + Math.pow(random(), 1.6) * (row ? 88 : 66);
    const distance = radius + (random() - 0.5) * 13;
    matrix.position.set(Math.sin(angle) * distance, height * 0.5 - 2, Math.cos(angle) * distance);
    matrix.rotation.set(0, Math.PI - angle, 0);
    matrix.scale.set(width, height, depth);
    matrix.updateMatrix();
    instances.push({ matrix: matrix.matrix.clone(), color: new THREE.Color(colors[Math.floor(random() * colors.length)]) });
  }
  return instances;
}

function CityLayer({ radius, row, opacity }: { radius: number; row: number; opacity: React.MutableRefObject<number> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const facade = useMemo(() => makeFacadeTexture(), []);
  const instances = useMemo(() => makeCityInstances(radius, row), [radius, row]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: facade,
    emissive: new THREE.Color(VICE_CITY.palette.cityLight),
    emissiveMap: facade,
    emissiveIntensity: row ? 0.26 : 0.38,
    roughness: 0.72,
    metalness: 0.18,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  }), [facade, row]);

  useEffect(() => () => {
    facade?.dispose();
    material.dispose();
  }, [facade, material]);

  useEffect(() => {
    if (!mesh.current) return;
    instances.forEach((instance, index) => {
      mesh.current!.setMatrixAt(index, instance.matrix);
      mesh.current!.setColorAt(index, instance.color);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [instances]);

  // React Three Fiber owns this frame loop; opacity is animated imperatively to avoid React renders.
  // eslint-disable-next-line react-hooks/immutability
  useFrame(() => {
    material.opacity = opacity.current; // eslint-disable-line react-hooks/immutability
    if (mesh.current) mesh.current.visible = opacity.current > 0.005;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, instances.length]} frustumCulled={false} raycast={ignoreRaycast}>
      <boxGeometry args={[1, 1, 1]} />
      <primitive object={material} attach="material" />
    </instancedMesh>
  );
}

function makeLeafGeometry(length: number, width: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.22, width * 0.38, length * 0.68, -length * 0.05, length, -length * 0.42);
  shape.bezierCurveTo(length * 0.75, -length * 0.28, length * 0.4, -length * 0.12, 0, 0);
  return new THREE.ShapeGeometry(shape, 8);
}

function Palm({ position, scale = 1, mix }: { position: [number, number, number]; scale?: number; mix: React.MutableRefObject<number> }) {
  const palm = useRef<THREE.Group>(null);
  const fronds = useRef<(THREE.Group | null)[]>([]);
  const trunk = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.35, 3.1, 0),
      new THREE.Vector3(0.82, 6.2, 0),
      new THREE.Vector3(1.45, 9.5, 0),
      new THREE.Vector3(2.2, 11.6, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.34, 7, false);
  }, []);
  const leaf = useMemo(() => makeLeafGeometry(7.7, 1.15), []);
  const trunkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: VICE_CITY.palette.palm, roughness: 0.84, metalness: 0.08 }), []);
  const leafMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: VICE_CITY.palette.palmLight,
    emissive: VICE_CITY.palette.magenta,
    emissiveIntensity: 0.34,
    roughness: 0.74,
    side: THREE.DoubleSide,
  }), []);
  const leafAngles = useMemo(() => Array.from({ length: 7 }, (_, index) => index * (Math.PI * 2 / 7)), []);

  useEffect(() => () => {
    trunk.dispose();
    leaf.dispose();
    trunkMaterial.dispose();
    leafMaterial.dispose();
  }, [leaf, leafMaterial, trunk, trunkMaterial]);

  useFrame(() => {
    const amount = smooth(mix.current);
    if (palm.current) {
      palm.current.visible = mix.current > 0.003;
      palm.current.scale.setScalar(scale * (0.12 + amount * 0.88));
      palm.current.rotation.z = Math.sin(amount * Math.PI) * (position[0] > 0 ? -0.035 : 0.035);
    }
    fronds.current.forEach((frond, index) => {
      if (!frond) return;
      const yaw = leafAngles[index];
      const folded = 1.05 + Math.sin(yaw) * 0.12;
      const open = -0.08 - Math.cos(yaw) * 0.1;
      frond.rotation.set(0, yaw, THREE.MathUtils.lerp(folded, open, amount));
    });
  });

  return (
    <group ref={palm} position={position}>
      <mesh geometry={trunk} material={trunkMaterial} castShadow={false} raycast={ignoreRaycast} />
      {leafAngles.map((angle, index) => (
        <group
          key={angle}
          ref={(node) => { fronds.current[index] = node; }}
          position={[2.2, 11.3, 0]}
        >
          <mesh geometry={leaf} material={leafMaterial} raycast={ignoreRaycast} />
        </group>
      ))}
    </group>
  );
}

function makeFloorGrid() {
  const positions: number[] = [];
  const near = 55;
  const far = 390;
  for (let index = -12; index <= 12; index += 1) {
    const x = index * 12;
    positions.push(x, -2.72, -near, x * 4.3, -2.72, -far);
  }
  for (let index = 0; index <= 18; index += 1) {
    const z = -near - (index / 18) * (far - near);
    positions.push(-far * 0.52, -2.72, z, far * 0.52, -2.72, z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export default function ViceCityWorld({ mix, lowPerformance }: { mix: React.MutableRefObject<number>; lowPerformance: boolean }) {
  const skyMaterial = useMemo(() => makeSkyMaterial(), []);
  const stars = useMemo(() => makeStarGeometry(), []);
  const grid = useMemo(() => makeFloorGrid(), []);
  const skyRef = useRef<THREE.Mesh>(null);
  const starMaterial = useMemo(() => new THREE.PointsMaterial({ color: "#ffe2ef", size: 1.25, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  const gridMaterial = useMemo(() => new THREE.LineBasicMaterial({ color: VICE_CITY.palette.magenta, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  const floorMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({ color: VICE_CITY.palette.floor, roughness: 0.27, metalness: 0.62, clearcoat: 0.52, clearcoatRoughness: 0.24, transparent: true, opacity: 0, depthWrite: false }), []);
  const starMaterialRef = useRef(starMaterial);
  const gridMaterialRef = useRef(gridMaterial);
  const floorMaterialRef = useRef(floorMaterial);

  useEffect(() => () => {
    skyMaterial.dispose();
    stars.dispose();
    grid.dispose();
    starMaterial.dispose();
    gridMaterial.dispose();
    floorMaterial.dispose();
  }, [floorMaterial, grid, gridMaterial, skyMaterial, starMaterial, stars]);

  // React Three Fiber owns this frame loop; scene materials animate without triggering React renders.
  // eslint-disable-next-line react-hooks/immutability
  useFrame(() => {
    const amount = smooth(mix.current);
    skyMaterial.uniforms.uMix.value = amount; // eslint-disable-line react-hooks/immutability
    starMaterialRef.current.opacity = amount * 0.82;
    gridMaterialRef.current.opacity = amount * (lowPerformance ? 0.16 : 0.3);
    floorMaterialRef.current.opacity = amount;
    if (skyRef.current) skyRef.current.visible = amount > 0.003;
  });

  const palms: { position: [number, number, number]; scale: number }[] = [
    { position: [-84, -2.8, -72], scale: 1.72 },
    { position: [84, -2.8, -72], scale: 1.82 },
    { position: [-125, -2.8, -150], scale: 1.18 },
    { position: [125, -2.8, -150], scale: 1.24 },
  ];

  return (
    <group>
      <mesh ref={skyRef} scale={VICE_CITY.skyRadius} renderOrder={-100} frustumCulled={false} raycast={ignoreRaycast}>
        <sphereGeometry args={[1, 32, 24]} />
        <primitive object={skyMaterial} attach="material" />
      </mesh>
      <points geometry={stars} material={starMaterial} frustumCulled={false} raycast={ignoreRaycast} />
      <CityLayer radius={VICE_CITY.cityRadii[0]} row={0} opacity={mix} />
      {!lowPerformance && <CityLayer radius={VICE_CITY.cityRadii[1]} row={1} opacity={mix} />}
      {palms.map((palm, index) => <Palm key={index} {...palm} mix={mix} />)}
      <mesh position={[0, -3.25, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={ignoreRaycast}>
        <planeGeometry args={[1200, 1200]} />
        <primitive object={floorMaterial} attach="material" />
      </mesh>
      <lineSegments geometry={grid} material={gridMaterial} frustumCulled={false} raycast={ignoreRaycast} />
    </group>
  );
}
