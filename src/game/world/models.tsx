/**
 * Low-poly models built from three.js primitives (no model files to download).
 * To use real glTF assets later (e.g. Kenney CC0 packs), replace a component
 * here with <primitive object={gltf.scene} /> and list the asset in CREDITS.md.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { NpcAnim } from './types';

const SKIN = '#c98b62';
const PANTS = '#2c3e66';

/** Simple Lambert material (cheap to render on phones). */
export function Mat({ color }: { color: string }) {
  return <meshLambertMaterial color={color} />;
}

export function Box({ size, color, position, rotation }: { size: [number, number, number]; color: string; position?: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <Mat color={color} />
    </mesh>
  );
}

export function HelmetModel({ color = '#F2B33D' }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color={color} />
      </mesh>
      <mesh position={[0, 0.005, 0.05]}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 12]} />
        <Mat color={color} />
      </mesh>
    </group>
  );
}

export function HammerModel() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <Box size={[0.05, 0.4, 0.05]} color="#8a5a2b" />
      <Box size={[0.18, 0.07, 0.07]} color="#7d8794" position={[0, 0.2, 0]} />
    </group>
  );
}

export function DrillModel() {
  return (
    <group>
      <Box size={[0.3, 0.12, 0.1]} color="#F28C28" position={[0, 0.12, 0]} />
      <Box size={[0.08, 0.18, 0.08]} color="#333a45" position={[-0.06, 0, 0]} />
      <mesh position={[0.2, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, 0.16, 6]} />
        <Mat color="#c0c6cf" />
      </mesh>
    </group>
  );
}

export function TapeModel() {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
        <Mat color="#F2D23D" />
      </mesh>
      <Box size={[0.12, 0.012, 0.03]} color="#e8e8e8" position={[0.13, -0.08, 0]} />
    </group>
  );
}

export function DocumentsModel() {
  return (
    <group rotation={[-0.3, 0, 0]}>
      <Box size={[0.3, 0.04, 0.22]} color="#2F6BDB" />
      <Box size={[0.26, 0.01, 0.2]} color="#ffffff" position={[0, 0.03, 0]} />
    </group>
  );
}

export function ItemModel({ kind }: { kind: string }) {
  switch (kind) {
    case 'helmet': return <HelmetModel />;
    case 'hammer': return <HammerModel />;
    case 'drill': return <DrillModel />;
    case 'tape': return <TapeModel />;
    case 'documents': return <DocumentsModel />;
    default: return <Box size={[0.2, 0.2, 0.2]} color="#999" />;
  }
}

interface PersonProps {
  color: string;
  hat?: 'helmet' | 'cap' | null;
  anim?: NpcAnim;
  held?: string | null;
  /** shared player position: NPCs turn to face it */
  facing?: React.MutableRefObject<THREE.Vector3>;
  /** shared "is moving" flag for the walk animation (player) */
  movingRef?: React.MutableRefObject<boolean>;
}

/** Blocky low-poly person with simple procedural animations. */
export function Person({ color, hat, anim = 'idle', held, facing, movingRef }: PersonProps) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Mesh>(null);
  const legR = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Mesh>(null);
  const armR = useRef<THREE.Mesh>(null);
  const t0 = useRef(0);
  const prevAnim = useRef(anim);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (prevAnim.current !== anim) {
      prevAnim.current = anim;
      t0.current = t;
    }
    const since = t - t0.current;
    // face the player (NPCs only)
    if (facing && root.current) {
      root.current.getWorldPosition(tmp);
      const target = Math.atan2(facing.current.x - tmp.x, facing.current.z - tmp.z);
      let d = target - root.current.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      root.current.rotation.y += d * Math.min(1, dt * 4);
    }
    if (head.current) {
      head.current.rotation.x = anim === 'nod' && since < 1.2 ? Math.sin(since * 10) * 0.35 : anim === 'talk' ? Math.sin(t * 9) * 0.06 : 0;
      head.current.rotation.y = anim === 'shake' && since < 1.2 ? Math.sin(since * 12) * 0.4 : 0;
    }
    const moving = movingRef?.current ?? false;
    const swing = moving ? Math.sin(t * 10) * 0.6 : 0;
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (armL.current) armL.current.rotation.x = -swing * 0.8 + (anim === 'talk' ? Math.sin(t * 5) * 0.25 : 0);
    if (armR.current) armR.current.rotation.x = held ? -1.1 : swing * 0.8;
  });

  return (
    <group ref={root}>
      {/* legs pivot at the hip */}
      <mesh ref={legL} position={[-0.13, 0.82, 0]} geometry={legGeo}><Mat color={PANTS} /></mesh>
      <mesh ref={legR} position={[0.13, 0.82, 0]} geometry={legGeo}><Mat color={PANTS} /></mesh>
      <Box size={[0.56, 0.62, 0.32]} color={color} position={[0, 1.15, 0]} />
      {/* reflective stripe */}
      <Box size={[0.57, 0.06, 0.33]} color="#e8eef5" position={[0, 1.05, 0]} />
      <mesh ref={armL} position={[-0.36, 1.42, 0]} geometry={armGeo}><Mat color={color} /></mesh>
      <mesh ref={armR} position={[0.36, 1.42, 0]} geometry={armGeo}>
        <Mat color={color} />
        {held && (
          <group position={[0, -0.6, 0.12]} rotation={[1.1, 0, 0]}>
            <ItemModel kind={held} />
          </group>
        )}
      </mesh>
      <group ref={head} position={[0, 1.5, 0]}>
        <Box size={[0.34, 0.36, 0.34]} color={SKIN} position={[0, 0.2, 0]} />
        {/* eyes: show which way the person faces */}
        <Box size={[0.05, 0.05, 0.02]} color="#1b1b1b" position={[-0.08, 0.24, 0.175]} />
        <Box size={[0.05, 0.05, 0.02]} color="#1b1b1b" position={[0.08, 0.24, 0.175]} />
        {hat === 'helmet' && <group position={[0, 0.38, 0]}><HelmetModel color={color === '#F28C28' ? '#ffffff' : '#F2B33D'} /></group>}
        {hat === 'cap' && (
          <group position={[0, 0.4, 0]}>
            <mesh><cylinderGeometry args={[0.19, 0.19, 0.1, 10]} /><Mat color="#13203B" /></mesh>
            <Box size={[0.3, 0.02, 0.16]} color="#13203B" position={[0, -0.04, 0.16]} />
          </group>
        )}
      </group>
    </group>
  );
}

// Shared geometries (translated so they rotate around the top = shoulder/hip)
const legGeo = new THREE.BoxGeometry(0.2, 0.8, 0.22).translate(0, -0.4, 0);
const armGeo = new THREE.BoxGeometry(0.15, 0.6, 0.18).translate(0, -0.3, 0);

export function TruckModel() {
  const wheels: [number, number][] = [[-0.95, 1.6], [0.95, 1.6], [-0.95, -0.6], [0.95, -0.6], [-0.95, -2.6], [0.95, -2.6]];
  return (
    <group>
      {/* cab at the front (+z) */}
      <Box size={[2, 1.7, 1.6]} color="#2F6BDB" position={[0, 1.35, 1.9]} />
      <Box size={[1.8, 0.7, 0.05]} color="#bfe0ff" position={[0, 1.7, 2.71]} />
      {/* trailer */}
      <Box size={[2.1, 2.2, 4.6]} color="#eef1f6" position={[0, 1.6, -1.3]} />
      <Box size={[2.12, 0.3, 4.62]} color="#F2B33D" position={[0, 0.65, -1.3]} />
      {wheels.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.42, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.42, 0.3, 12]} />
          <Mat color="#20242b" />
        </mesh>
      ))}
    </group>
  );
}

/** Text on a plane via a canvas texture (no font download). */
export function useLabelTexture(text: string, bg = '#13203B', fg = '#F2B33D') {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = bg;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = fg;
    g.font = 'bold 92px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [text, bg, fg]);
}

/** Ring on the ground under usable things. */
export function MarkerRing({ active, hint }: { active: boolean; hint: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ref.current) {
      const k = 1 + Math.sin(s.clock.elapsedTime * 4) * (active || hint ? 0.12 : 0.04);
      ref.current.scale.set(k, k, k);
    }
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[0.45, 0.6, 24]} />
      <meshBasicMaterial color={hint ? '#F2B33D' : active ? '#2F6BDB' : '#ffffff'} transparent opacity={hint || active ? 0.95 : 0.55} />
    </mesh>
  );
}
