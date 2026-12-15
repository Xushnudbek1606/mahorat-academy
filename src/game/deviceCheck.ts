/** Decides whether to start in 3D or in Lite 2D mode. */

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Very weak devices go straight to 2D. A low measured FPS can switch later. */
export function looksSlow(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return true;
  return false;
}

export type ModeReason = 'auto-3d' | 'no-webgl' | 'slow-device' | 'low-fps' | 'user' | '3d-failed';

export function initialMode(): { mode: '3d' | '2d'; reason: ModeReason } {
  try {
    const saved = localStorage.getItem('mahorat.sim.mode');
    if (saved === '2d' || saved === '3d') {
      if (saved === '3d' && !hasWebGL()) return { mode: '2d', reason: 'no-webgl' };
      return { mode: saved, reason: 'user' };
    }
  } catch { /* ignore */ }
  if (!hasWebGL()) return { mode: '2d', reason: 'no-webgl' };
  if (looksSlow()) return { mode: '2d', reason: 'slow-device' };
  return { mode: '3d', reason: 'auto-3d' };
}

export function saveMode(mode: '3d' | '2d') {
  try { localStorage.setItem('mahorat.sim.mode', mode); } catch { /* ignore */ }
}
