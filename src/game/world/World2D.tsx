/**
 * Lite 2D mode: same level, same steps, drawn as a flat picture with big tap
 * targets. Used when WebGL is missing or the phone is too slow for 3D.
 */
import { useEffect, useState } from 'react';
import { HardHat, Hammer, Drill, Ruler, FileText, UserRound, Truck } from 'lucide-react';
import type { WorldProps } from './types';

const ICONS: Record<string, typeof Hammer> = { helmet: HardHat, hammer: Hammer, drill: Drill, tape: Ruler, documents: FileText };

export default function World2D({ level, state, onInteract }: WorldProps) {
  const active = new Set(state.active);
  // truck position (percent); animates to the tapped ramp before reporting it
  const [truckAt, setTruckAt] = useState<[number, number] | null>(level.truck?.pos2d ?? null);
  const [driving, setDriving] = useState(false);
  useEffect(() => setTruckAt(level.truck?.pos2d ?? null), [level.id, level.truck]);

  const driveTo = (id: string, p: [number, number]) => {
    if (driving) return;
    setDriving(true);
    setTruckAt([p[0], p[1] + 14]);
    setTimeout(() => {
      setDriving(false);
      onInteract(id);
    }, 900);
  };

  const construction = level.scene === 'construction';
  const workplace = level.scene === 'workplace';
  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      {/* backdrop */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <rect width="100" height="35" fill="#cfe8ff" />
        <rect y="35" width="100" height="65" fill={construction ? '#d9c39a' : workplace ? '#c9ced6' : '#9cc47a'} />
        {workplace ? (
          <>
            <rect width="100" height="35" fill="#e9eef5" />
            <rect y="26" width="100" height="2.5" fill="#2F6BDB" />
            <rect x="10" y="8" width="10" height="27" fill="#8a5a2b" />
            <rect x="55" y="6" width="26" height="14" fill="#9fd0ff" />
            <rect x="35" y="52" width="30" height="4" fill="#8a5a2b" />
            <rect x="2" y="40" width="6" height="30" fill="#9aa3b2" />
            <rect x="2.5" y="44" width="5" height="5" fill="#F2B33D" />
            <rect x="2.5" y="54" width="5" height="5" fill="#c0623f" />
          </>
        ) : construction ? (
          <>
            <rect x="82" y="5" width="3" height="30" fill="#F2B33D" />
            <rect x="55" y="5" width="30" height="2.5" fill="#F2B33D" />
            <rect x="8" y="30" width="34" height="10" fill="#b9bcc2" />
            <rect x="8" y="28" width="34" height="2.5" fill="#b07a43" />
            <rect x="8" y="40" width="34" height="2.5" fill="#b07a43" />
            <rect x="62" y="24" width="26" height="14" fill="#c0623f" />
            <rect x="50" y="68" width="48" height="3" fill="#8a5a2b" />
            <rect x="6" y="68" width="16" height="3" fill="#8a5a2b" />
          </>
        ) : (
          <>
            <rect x="0" y="2" width="100" height="10" fill="#d7dde6" />
            <rect x="0" y="0" width="100" height="2.5" fill="#13203B" />
            <rect x="0" y="12" width="100" height="22" fill="#6b7280" />
            <rect x="40" y="34" width="20" height="66" fill="#4b5563" />
            <rect x="8" y="40" width="16" height="12" fill="#f1f5f9" />
            <rect x="6" y="38" width="20" height="3" fill="#2F6BDB" />
            {/* barrier */}
            <rect x="25" y="46" width="2" height="6" fill="#13203B" />
            {state.barrierOpen ? (
              <rect x="25.5" y="20" width="1.6" height="27" fill="#dc2626" />
            ) : (
              <rect x="26" y="46" width="34" height="1.8" fill="#dc2626" />
            )}
          </>
        )}
      </svg>

      {/* ramps (drive steps) */}
      {level.zones?.map((z) => {
        const can = active.has(z.id);
        return (
          <button
            key={z.id}
            type="button"
            disabled={!can || driving}
            onClick={() => driveTo(z.id, z.pos2d)}
            aria-label={`Ramp ${z.label}`}
            className={`absolute grid h-[18%] w-[16%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-lg border-4 font-display text-3xl font-bold ${
              state.hintTarget === z.id ? 'border-gold bg-gold text-navy' : 'border-white/70 bg-navy text-gold'
            } ${can ? 'animate-pulse' : ''}`}
            style={{ left: `${z.pos2d[0]}%`, top: `${z.pos2d[1]}%` }}
          >
            {z.label}
          </button>
        );
      })}

      {/* truck */}
      {truckAt && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[900ms] ease-in-out"
          style={{ left: `${truckAt[0]}%`, top: `${truckAt[1]}%` }}
          aria-hidden="true"
        >
          <span className="grid size-16 place-items-center rounded-2xl bg-blue text-white shadow-lg"><Truck className="size-10" /></span>
        </div>
      )}

      {/* NPCs */}
      {level.npcs.map((n) => {
        const anim = state.npcAnim[n.id] ?? 'idle';
        const can = active.has(n.id);
        return (
          <button
            key={n.id}
            type="button"
            disabled={!can}
            onClick={() => onInteract(n.id)}
            aria-label={n.name.uz}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 disabled:cursor-default"
            style={{ left: `${n.pos2d[0]}%`, top: `${n.pos2d[1]}%` }}
          >
            <span
              className={`npc2d grid size-20 place-items-center rounded-full border-4 ${can ? 'border-gold' : 'border-white'} npc-${anim}`}
              style={{ background: n.color }}
            >
              <UserRound aria-hidden="true" className="size-12 text-white" />
            </span>
            <span className="rounded-full bg-navy px-2 py-0.5 text-xs font-bold text-white">{n.name.uz}</span>
          </button>
        );
      })}

      {/* objects */}
      {level.objects.filter((o) => !state.taken.includes(o.id)).map((o) => {
        const Icon = ICONS[o.kind] ?? FileText;
        const can = active.has(o.id);
        const hint = state.hintTarget === o.id;
        return (
          <button
            key={o.id}
            type="button"
            disabled={!can}
            onClick={() => onInteract(o.id)}
            aria-label={o.label.en ?? o.label.uz}
            className={`absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border-4 bg-white shadow-md transition ${
              hint ? 'border-gold ring-4 ring-gold/50' : can ? 'border-blue' : 'border-white opacity-80'
            }`}
            style={{ left: `${o.pos2d[0]}%`, top: `${o.pos2d[1]}%` }}
          >
            <Icon aria-hidden="true" className="size-8 text-navy" strokeWidth={2.2} />
          </button>
        );
      })}
    </div>
  );
}
