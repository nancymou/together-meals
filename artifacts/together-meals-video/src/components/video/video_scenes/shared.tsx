import { useMemo, useState } from 'react';
import { useSceneTimer } from '@/lib/video';

export const C = {
  cream: 'hsl(36 60% 94%)', card: 'hsl(38 70% 97%)', ink: 'hsl(340 35% 16%)',
  tomato: 'hsl(12 78% 52%)', plum: 'hsl(340 38% 22%)', gold: 'hsl(42 92% 62%)',
  muted: 'hsl(340 14% 40%)', border: 'hsl(30 35% 82%)', green: 'hsl(152 60% 32%)',
};
export const ease = [0.2, 0.7, 0.2, 1] as const;

/** Returns the index of the last fired step; steps are ms offsets. */
export function useSteps(times: number[]) {
  const [step, setStep] = useState(0);
  const events = useMemo(
    () => times.map((t, i) => ({ time: t, callback: () => setStep(i + 1) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [times.join(',')],
  );
  useSceneTimer(events);
  return step;
}

export function Eyebrow({ children, color = C.tomato }: { children: React.ReactNode; color?: string }) {
  return (
    <p style={{ color, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontSize: '1.9vh' }}>
      {children}
    </p>
  );
}
