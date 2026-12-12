/** Level registry. To add a level: create a JSON file here and add it to this list. */
import type { Level } from '../types';
import builderMorning from './builder-morning.json';
import driverCheckpoint from './driver-checkpoint.json';

export const levels = [builderMorning, driverCheckpoint] as unknown as Level[];

export function getLevel(id: string): Level | undefined {
  return levels.find((l) => l.id === id);
}
