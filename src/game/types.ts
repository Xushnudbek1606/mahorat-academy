/**
 * Simulator level format. Levels are plain JSON files in src/game/levels/.
 * Add a level = add a JSON file + register it in levels/index.ts. No other code changes.
 *
 * Coordinates: x = left/right, z = towards the camera (metres). pos2d = [x%, y%]
 * on the Lite 2D picture.
 */
import type { LangCode } from '../lib/content';

export type Localized = Partial<Record<LangCode, string>>;

export interface LevelNpc {
  id: string;
  name: { uz: string } & Localized;
  position: [number, number];
  pos2d: [number, number];
  /** clothing colour (vest) */
  color: string;
  hat?: 'helmet' | 'cap';
}

export interface LevelObject {
  id: string;
  /** which model to draw: helmet | hammer | drill | tape | documents */
  kind: string;
  /** word in the target language (shown on the action button) and Uzbek meaning */
  label: { uz: string } & Localized;
  position: [number, number];
  pos2d: [number, number];
}

export interface LevelZone {
  id: string;
  label: string; // e.g. "4"
  position: [number, number];
  size: [number, number];
  pos2d: [number, number];
}

export interface VoiceAnswer {
  /** the model answer (spoken back slowly as a hint, shown on the phrase card) */
  expected: string;
  /** pronunciation in Uzbek Latin letters */
  pron: string;
  /** other complete answers that are also correct */
  accepted?: string[];
  /** required keywords; "a|b" = either word. Pass if ≥ 70% are present. */
  keywords: string[];
  /** two wrong phrase cards */
  distractors: [string, string];
}

interface StepBase {
  id: string;
  /** NPC who speaks / is involved */
  npc: string;
  /** the NPC line in each language. Omit for "silent" steps (instruction only). */
  say?: Localized;
  /** Uzbek meaning of the NPC line (the "Show Uzbek" toggle) */
  sayUz?: string;
  /** short task text in Uzbek, shown under the subtitles */
  task: string;
  /** Izohchi tip in Uzbek when the player is wrong */
  tip: string;
  /** the same tip for another target language (it names the words in that language); falls back to `tip` */
  tips?: Localized;
  /** NPC reaction line after success (optional) */
  reply?: Localized;
  /** virtual salary for this step */
  reward: number;
}

export interface VoiceStep extends StepBase {
  type: 'voice';
  /** Uzbek meaning of the expected answer */
  answerUz: string;
  answer: Partial<Record<LangCode, VoiceAnswer>>;
}

export interface ActionStep extends StepBase {
  type: 'action';
  /** object to pick up */
  target: string;
  /** "wear" = put it on (helmet); "hold" = carry it */
  effect: 'wear' | 'hold';
  /** if set, the player must then bring the object to this NPC */
  deliverTo?: string;
  /** Uzbek task text for the delivery part */
  deliverTask?: string;
}

export interface DriveStep extends StepBase {
  type: 'drive';
  /** zone the truck must reach */
  target: string;
  /** opened when the step starts */
  opens?: string;
}

export type Step = VoiceStep | ActionStep | DriveStep;

export interface Level {
  id: string;
  code: string; // "A", "B"
  profession: string;
  scene: 'construction' | 'checkpoint' | 'workplace';
  access: 'free' | 'premium';
  title: string;
  subtitle: string;
  languages: LangCode[];
  player: { start: [number, number]; pos2d: [number, number] };
  /** optional truck (checkpoint scene) */
  truck?: { start: [number, number]; pos2d: [number, number] };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** z-line of the barrier (blocks movement until opened) */
  barrier?: { id: string; z: number };
  npcs: LevelNpc[];
  objects: LevelObject[];
  zones?: LevelZone[];
  steps: Step[];
}
