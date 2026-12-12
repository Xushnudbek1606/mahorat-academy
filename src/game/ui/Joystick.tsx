/** On-screen joystick for phones. Writes a direction (-1..1) into a shared ref. */
import { useRef, useState, type MutableRefObject } from 'react';

const SIZE = 120;
const KNOB = 52;

export default function Joystick({ input, label }: { input: MutableRefObject<{ x: number; y: number }>; label: string }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const r = base.current!.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const max = (SIZE - KNOB) / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    setKnob({ x: dx, y: dy });
    input.current = { x: dx / max, y: -dy / max };
  };
  const reset = () => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    input.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={base}
      role="application"
      aria-label={label}
      className="relative touch-none rounded-full border-2 border-white/60 bg-navy/35 backdrop-blur-sm"
      style={{ width: SIZE, height: SIZE }}
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => { if (pointer.current === e.pointerId) update(e.clientX, e.clientY); }}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <div
        className="pointer-events-none absolute rounded-full bg-white shadow-lg"
        style={{ width: KNOB, height: KNOB, left: (SIZE - KNOB) / 2 + knob.x, top: (SIZE - KNOB) / 2 + knob.y }}
      />
    </div>
  );
}
