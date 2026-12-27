/**
 * Level registry.
 * - Hand-made levels: create a JSON file here and add it to `handMade`.
 * - Every other profession gets a conversation shift built from phrases.json (see talk.ts).
 */
import type { Level } from '../types';
import builderMorning from './builder-morning.json';
import driverCheckpoint from './driver-checkpoint.json';
import { buildTalkLevels } from './talk';

const handMade = [builderMorning, driverCheckpoint] as unknown as Level[];

export const levels: Level[] = [
  ...handMade,
  ...buildTalkLevels(new Set(handMade.map((l) => l.profession)), 'A'.charCodeAt(0) + handMade.length),
];

export function getLevel(id: string): Level | undefined {
  return levels.find((l) => l.id === id);
}
