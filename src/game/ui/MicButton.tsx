/** Big hold-to-talk button (pointer or keyboard: hold Space/Enter). */
import { Mic } from 'lucide-react';

interface Props {
  listening: boolean;
  disabled?: boolean;
  label: string;
  onStart: () => void;
  onStop: () => void;
}

export default function MicButton({ listening, disabled, label, onStart, onStop }: Props) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      aria-pressed={listening}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        onStart();
      }}
      onPointerUp={onStop}
      onPointerCancel={onStop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); onStart(); }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onStop(); }
      }}
      className={`relative flex min-h-16 flex-1 touch-none select-none items-center justify-center gap-3 rounded-2xl px-4 text-[18px] font-bold transition ${
        listening ? 'bg-red-600 text-white' : 'bg-blue text-white hover:bg-blue-dark'
      } disabled:opacity-50`}
    >
      {listening && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-2xl bg-red-500/40" />}
      <Mic aria-hidden="true" className="relative size-7" />
      <span className="relative">{label}</span>
    </button>
  );
}
