/**
 * 3D world (React Three Fiber). Lazy-loaded: three.js is only downloaded
 * when the player actually starts a shift in 3D mode.
 */
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldProps } from './types';
import type { Level } from '../types';
import { Box, ItemModel, MarkerRing, Mat, Person, TruckModel, useLabelTexture } from './models';

const WALK_SPEED = 3.2;
const DRIVE_SPEED = 5.5;
const NEAR_OBJECT = 1.3;
const NEAR_NPC = 1.9;

type Target = { id: string | null; x: number; z: number; reach: number };

export default function World3D(props: WorldProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 50, position: [0, 10, 14], near: 0.1, far: 120 }}
      style={{ touchAction: 'none' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          props.onFail?.();
        });
      }}
    >
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  );
}

function Scene({ level, state, input, actionTick, onInteract, onNear, onLowFps }: WorldProps) {
  const playerPos = useRef(new THREE.Vector3(level.player.start[0], 0, level.player.start[1]));
  const movingRef = useRef(false);
  const target = useRef<Target | null>(null);
  const nearRef = useRef<string | null>(null);

  const objects = level.objects.filter((o) => !state.taken.includes(o.id));
  const active = new Set(state.active);

  const goTo = (e: ThreeEvent<MouseEvent>, id: string | null, x: number, z: number, reach: number) => {
    e.stopPropagation();
    target.current = { id, x, z, reach };
  };

  // Action button: use whatever is near.
  useEffect(() => {
    if (actionTick > 0 && nearRef.current) onInteract(nearRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionTick]);

  return (
    <>
      <color attach="background" args={['#cfe8ff']} />
      <fog attach="fog" args={['#cfe8ff', 30, 70]} />
      <hemisphereLight args={['#ffffff', '#a89a7a', 1.6]} />
      <directionalLight position={[6, 12, 6]} intensity={1.5} />

      {/* ground: click to walk there */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(e) => goTo(e, null, e.point.x, e.point.z, 0.2)}>
        <planeGeometry args={[80, 80]} />
        <Mat color={GROUND[level.scene]} />
      </mesh>

      {level.scene === 'construction' && <ConstructionSet />}
      {level.scene === 'checkpoint' && <CheckpointSet level={level} barrierOpen={state.barrierOpen} />}
      {level.scene === 'workplace' && <WorkplaceSet />}

      {level.npcs.map((n) => (
        <group key={n.id} position={[n.position[0], 0, n.position[1]]} onClick={(e) => goTo(e, n.id, n.position[0], n.position[1], NEAR_NPC - 0.3)}>
          <Person color={n.color} hat={n.hat} anim={state.npcAnim[n.id] ?? 'idle'} facing={playerPos} />
          {active.has(n.id) && <MarkerRing active hint={state.hintTarget === n.id} />}
        </group>
      ))}

      {objects.map((o) => (
        <group key={o.id} position={[o.position[0], 0, o.position[1]]} onClick={(e) => goTo(e, o.id, o.position[0], o.position[1], NEAR_OBJECT - 0.4)}>
          <group position={[0, 1.05, 0]} scale={1.8}><ItemModel kind={o.kind} /></group>
          {/* invisible larger hit box: easier to tap on a phone */}
          <mesh position={[0, 1, 0]} visible={false}><boxGeometry args={[1.1, 1.2, 1.1]} /></mesh>
          <MarkerRing active={active.has(o.id)} hint={state.hintTarget === o.id} />
        </group>
      ))}

      {level.zones?.map((z) => (
        <Zone key={z.id} label={z.label} position={z.position} size={z.size} hint={state.hintTarget === z.id}
          onClick={(e) => goTo(e, z.id, z.position[0], z.position[1], 0.3)} />
      ))}

      {/* parked truck while on foot */}
      {level.truck && state.mode === 'walk' && (
        <group position={[level.truck.start[0], 0, level.truck.start[1]]} rotation={[0, Math.PI, 0]}>
          <TruckModel />
        </group>
      )}

      <Player
        level={level} state={state} input={input} pos={playerPos} movingRef={movingRef} target={target}
        nearRef={nearRef} onNear={onNear} onInteract={onInteract} onLowFps={onLowFps}
      />
    </>
  );
}

interface PlayerProps extends Pick<WorldProps, 'level' | 'state' | 'input' | 'onNear' | 'onInteract' | 'onLowFps'> {
  pos: React.MutableRefObject<THREE.Vector3>;
  movingRef: React.MutableRefObject<boolean>;
  target: React.MutableRefObject<Target | null>;
  nearRef: React.MutableRefObject<string | null>;
}

/** Movement, camera follow, proximity checks, zone entry and FPS watchdog. */
function Player({ level, state, input, pos, movingRef, target, nearRef, onNear, onInteract, onLowFps }: PlayerProps) {
  const group = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const heading = useRef(Math.PI); // facing -z (towards the scene)
  const inZone = useRef<string | null>(null);
  const fps = useRef({ frames: 0, time: 0, low: 0, warm: 0, reported: false });
  const stateRef = useRef(state);
  stateRef.current = state;
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const desired = useMemo(() => new THREE.Vector3(), []);

  // Entering the truck: the player continues from the truck's position.
  useEffect(() => {
    if (state.mode === 'drive' && level.truck) {
      pos.current.set(level.truck.start[0], 0, level.truck.start[1]);
      heading.current = Math.PI;
      target.current = null;
    }
  }, [state.mode, level.truck, pos, target]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = stateRef.current;
    const driving = s.mode === 'drive';

    // --- FPS watchdog: after 3 s warm-up, three slow 2-second windows → suggest 2D
    const f = fps.current;
    f.frames++;
    f.time += rawDt;
    if (f.time >= 2) {
      const value = f.frames / f.time;
      if (f.warm < 1) f.warm++;
      else if (value < 15) f.low++;
      else f.low = 0;
      if (f.low >= 3 && !f.reported) {
        f.reported = true;
        onLowFps?.();
      }
      f.frames = 0;
      f.time = 0;
    }

    // --- movement direction: joystick/keys first, otherwise auto-walk to a tapped target
    let dx = input.current.x;
    let dz = -input.current.y;
    const manual = Math.hypot(dx, dz) > 0.15;
    if (manual) target.current = null;
    else if (target.current) {
      const t = target.current;
      const vx = t.x - pos.current.x;
      const vz = t.z - pos.current.z;
      const dist = Math.hypot(vx, vz);
      if (dist <= t.reach) {
        target.current = null;
        dx = 0;
        dz = 0;
        if (t.id && !driving && s.active.includes(t.id)) onInteract(t.id);
      } else {
        dx = vx / dist;
        dz = vz / dist;
      }
    } else {
      dx = 0;
      dz = 0;
    }
    const len = Math.hypot(dx, dz);
    movingRef.current = len > 0.15;
    if (movingRef.current) {
      const k = Math.min(1, len);
      const speed = (driving ? DRIVE_SPEED : WALK_SPEED) * k;
      pos.current.x += (dx / len) * speed * dt;
      pos.current.z += (dz / len) * speed * dt;
      const want = Math.atan2(dx, dz);
      let d = want - heading.current;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      heading.current += d * Math.min(1, dt * (driving ? 4 : 10));
    }

    // --- keep inside the level; the barrier blocks until it opens
    const b = level.bounds;
    pos.current.x = THREE.MathUtils.clamp(pos.current.x, b.minX, b.maxX);
    pos.current.z = THREE.MathUtils.clamp(pos.current.z, b.minZ, b.maxZ);
    if (level.barrier && !s.barrierOpen) pos.current.z = Math.max(pos.current.z, level.barrier.z + (driving ? 3 : 0.8));

    if (group.current) {
      group.current.position.copy(pos.current);
      group.current.rotation.y = heading.current;
    }

    // --- what is near? (on foot)
    if (!driving) {
      let best: string | null = null;
      let bestD = Infinity;
      for (const o of level.objects) {
        if (!s.active.includes(o.id)) continue;
        const d = Math.hypot(o.position[0] - pos.current.x, o.position[1] - pos.current.z);
        if (d < NEAR_OBJECT && d < bestD) { best = o.id; bestD = d; }
      }
      for (const n of level.npcs) {
        if (!s.active.includes(n.id)) continue;
        const d = Math.hypot(n.position[0] - pos.current.x, n.position[1] - pos.current.z);
        if (d < NEAR_NPC && d < bestD) { best = n.id; bestD = d; }
      }
      if (best !== nearRef.current) {
        nearRef.current = best;
        onNear(best);
      }
    } else {
      if (nearRef.current) { nearRef.current = null; onNear(null); }
      // --- zones (driving): entering a zone counts as an action
      let hit: string | null = null;
      for (const z of level.zones ?? []) {
        if (Math.abs(pos.current.x - z.position[0]) < z.size[0] / 2 && Math.abs(pos.current.z - z.position[1]) < z.size[1] / 2) hit = z.id;
      }
      if (hit !== inZone.current) {
        inZone.current = hit;
        if (hit) {
          target.current = null;
          onInteract(hit);
        }
      }
    }

    // --- camera follows from behind/above
    // portrait phones see less sideways → pull the camera back
    const portrait = size.width / size.height < 0.9 ? 1.45 : 1;
    const camDist = (driving ? 13 : 8.5) * portrait;
    const camHeight = (driving ? 12 : 8) * portrait;
    desired.set(pos.current.x, camHeight, pos.current.z + camDist);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 4));
    lookAt.set(pos.current.x, 0.8, pos.current.z - 1.5);
    camera.lookAt(lookAt);
  });

  return (
    <group ref={group}>
      {state.mode === 'drive' ? (
        <TruckModel />
      ) : (
        <Person color="#2F6BDB" hat={state.wearing.includes('helmet') ? 'helmet' : null} held={state.held ? level.objects.find((o) => o.id === state.held)?.kind : null} movingRef={movingRef} />
      )}
    </group>
  );
}

function Zone({ label, position, size, hint, onClick }: { label: string; position: [number, number]; size: [number, number]; hint: boolean; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const tex = useLabelTexture(label);
  return (
    <group position={[position[0], 0, position[1]]} onClick={onClick}>
      {/* parking box on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={size} />
        <meshBasicMaterial color={hint ? '#F2B33D' : '#6b7280'} transparent opacity={hint ? 0.7 : 0.5} />
      </mesh>
      {/* dock door with the number */}
      <Box size={[size[0] - 0.2, 2.6, 0.2]} color="#9aa3ae" position={[0, 1.3, -size[1] / 2 - 0.3]} />
      <mesh position={[0, 3.4, -size[1] / 2 - 0.15]}>
        <planeGeometry args={[1.2, 1.2]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
}

/** Static construction-site set dressing. */
const GROUND: Record<Level['scene'], string> = { construction: '#d9c39a', checkpoint: '#9cc47a', workplace: '#c9ced6' };

/** Neutral indoor workplace for the conversation shifts of every profession. */
function WorkplaceSet() {
  return (
    <group>
      {/* back and side walls */}
      <Box size={[18, 4, 0.3]} color="#e9eef5" position={[0, 2, -7]} />
      <Box size={[0.3, 4, 14]} color="#dfe5ee" position={[-9, 2, 0]} />
      <Box size={[0.3, 4, 14]} color="#dfe5ee" position={[9, 2, 0]} />
      <Box size={[18, 0.4, 0.32]} color="#2F6BDB" position={[0, 1.1, -6.84]} />
      {/* door and window */}
      <Box size={[1.6, 2.8, 0.1]} color="#8a5a2b" position={[-6, 1.4, -6.8]} />
      <Box size={[4, 1.6, 0.1]} color="#9fd0ff" position={[3, 2.4, -6.8]} />
      {/* table with papers */}
      <Box size={[3, 0.1, 1.2]} color="#8a5a2b" position={[0, 0.82, -3]} />
      {[-1.3, 1.3].map((x) => <Box key={x} size={[0.1, 0.8, 1]} color="#6b4421" position={[x, 0.4, -3]} />)}
      <Box size={[0.6, 0.02, 0.4]} color="#ffffff" position={[0.6, 0.88, -3]} />
      {/* shelves with boxes */}
      <Box size={[0.6, 2.4, 3]} color="#9aa3b2" position={[-8.4, 1.2, -2]} />
      {[0.6, 1.4, 2.2].map((y) => <Box key={y} size={[0.55, 0.5, 0.8]} color="#F2B33D" position={[-8.3, y, -2.6]} />)}
      {[0.6, 1.4].map((y) => <Box key={y} size={[0.55, 0.5, 0.8]} color="#c0623f" position={[-8.3, y, -1.4]} />)}
      {/* plant */}
      <Box size={[0.6, 0.6, 0.6]} color="#b07a43" position={[7.8, 0.3, -6]} />
      <Box size={[0.9, 1.1, 0.9]} color="#3f9b5a" position={[7.8, 1.15, -6]} />
    </group>
  );
}

function ConstructionSet() {
  const fence = useMemo(() => {
    const posts: [number, number][] = [];
    for (let x = -9; x <= 9; x += 2) { posts.push([x, -7]); }
    for (let z = -7; z <= 7; z += 2) { posts.push([-9, z]); posts.push([9, z]); }
    return posts;
  }, []);
  return (
    <group>
      {/* concrete slab with formwork (the "formwork" the foreman asks about) */}
      <Box size={[6, 0.1, 3.4]} color="#b9bcc2" position={[-3.5, 0.05, -4.6]} />
      {[[-3.5, -6.3, 6, 0.2], [-3.5, -2.9, 6, 0.2]].map(([x, z, w, d]) => <Box key={`f${z}`} size={[w, 0.6, d]} color="#b07a43" position={[x, 0.35, z]} />)}
      {[[-6.5, -4.6], [-0.5, -4.6]].map(([x, z]) => <Box key={`g${x}`} size={[0.2, 0.6, 3.6]} color="#b07a43" position={[x, 0.35, z]} />)}
      {/* rebar */}
      {[-5.5, -4.5, -3.5, -2.5, -1.5].map((x) => <Box key={`r${x}`} size={[0.05, 1.4, 0.05]} color="#6d4c3d" position={[x, 0.75, -4.6]} />)}
      {/* brick wall in progress */}
      <Box size={[4, 1.6, 0.5]} color="#c0623f" position={[4.5, 0.8, -5]} />
      <Box size={[2, 0.5, 0.5]} color="#c0623f" position={[3.5, 1.85, -5]} />
      {/* bench for the helmet */}
      <Box size={[1.4, 0.1, 0.7]} color="#8a5a2b" position={[-5, 0.82, 2]} />
      <Box size={[0.1, 0.8, 0.6]} color="#6b4421" position={[-5.6, 0.4, 2]} />
      <Box size={[0.1, 0.8, 0.6]} color="#6b4421" position={[-4.4, 0.4, 2]} />
      {/* tool table */}
      <Box size={[4.4, 0.1, 0.9]} color="#8a5a2b" position={[5, 0.82, 1.5]} />
      {[3, 7].map((x) => <Box key={`t${x}`} size={[0.1, 0.8, 0.8]} color="#6b4421" position={[x, 0.4, 1.5]} />)}
      {/* cement bags + crane mast */}
      <Box size={[1.2, 0.5, 0.8]} color="#e8e1cf" position={[-7, 0.25, -1]} />
      <Box size={[0.6, 9, 0.6]} color="#F2B33D" position={[7.5, 4.5, -6.5]} />
      <Box size={[8, 0.5, 0.5]} color="#F2B33D" position={[5, 9, -6.5]} />
      {fence.map(([x, z]) => <Box key={`p${x},${z}`} size={[0.15, 1.2, 0.15]} color="#e9eef5" position={[x, 0.6, z]} />)}
      <Box size={[18, 0.1, 0.05]} color="#F28C28" position={[0, 0.9, -7]} />
    </group>
  );
}

/** Border checkpoint: road, booth, barrier, warehouse with ramps. */
function CheckpointSet({ level, barrierOpen }: { level: Level; barrierOpen: boolean }) {
  const arm = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (arm.current) {
      const want = barrierOpen ? -Math.PI / 2.2 : 0;
      arm.current.rotation.z += (want - arm.current.rotation.z) * Math.min(1, dt * 3);
    }
  });
  const bz = level.barrier?.z ?? 0;
  return (
    <group>
      {/* road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[6, 40]} />
        <Mat color="#4b5563" />
      </mesh>
      {[-12, -6, 0, 6].map((z) => <Box key={z} size={[0.2, 0.02, 2]} color="#f8fafc" position={[0, 0.02, z + 3]} />)}
      {/* yard in front of the warehouse */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -12]}>
        <planeGeometry args={[24, 9]} />
        <Mat color="#6b7280" />
      </mesh>
      <Box size={[24, 5, 2]} color="#d7dde6" position={[0, 2.5, -16.6]} />
      <Box size={[24.4, 0.4, 2.4]} color="#13203B" position={[0, 5.1, -16.6]} />
      {/* booth */}
      <Box size={[2.2, 2.4, 2.2]} color="#f1f5f9" position={[-4.2, 1.2, 0.6]} />
      <Box size={[1.8, 0.8, 0.05]} color="#bfe0ff" position={[-4.2, 1.6, 1.72]} />
      <Box size={[2.6, 0.25, 2.6]} color="#2F6BDB" position={[-4.2, 2.5, 0.6]} />
      {/* barrier */}
      <Box size={[0.3, 1.1, 0.3]} color="#13203B" position={[-3.1, 0.55, bz]} />
      <group ref={arm} position={[-3.1, 1.05, bz]}>
        {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} size={[1, 0.18, 0.18]} color={i % 2 ? '#ffffff' : '#dc2626'} position={[0.5 + i, 0, 0]} />)}
      </group>
      {/* sign */}
      <Box size={[0.15, 2.4, 0.15]} color="#13203B" position={[3.6, 1.2, 1]} />
      <Box size={[1.6, 0.8, 0.1]} color="#F2B33D" position={[3.6, 2.6, 1]} />
    </group>
  );
}
