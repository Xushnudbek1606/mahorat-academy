import type { MutableRefObject } from 'react';
import type { Level } from '../types';

export type NpcAnim = 'idle' | 'talk' | 'nod' | 'shake';

/** Everything the world needs to draw; owned by GameScreen (shared by 3D and 2D). */
export interface WorldState {
  /** objects the player is wearing (helmet) */
  wearing: string[];
  /** object the player is carrying */
  held: string | null;
  /** objects that are no longer in the scene (worn, carried or handed over) */
  taken: string[];
  barrierOpen: boolean;
  /** walk = on foot, drive = in the truck */
  mode: 'walk' | 'drive';
  npcAnim: Record<string, NpcAnim>;
  /** highlighted after repeated mistakes */
  hintTarget: string | null;
  /** objects/NPCs/zones the player can use right now */
  active: string[];
}

export interface WorldProps {
  level: Level;
  state: WorldState;
  /** joystick / keyboard direction, x right, y up (forward), each -1..1 */
  input: MutableRefObject<{ x: number; y: number }>;
  /** increments when the action button is pressed */
  actionTick: number;
  /** player used an object, NPC or zone */
  onInteract: (id: string) => void;
  /** nearest usable thing changed (for the action button label) */
  onNear: (id: string | null) => void;
  /** 3D only: the device can't keep up → switch to 2D */
  onLowFps?: () => void;
  /** 3D could not start or the GPU dropped the context: switch to 2D. */
  onFail?: () => void;
}
