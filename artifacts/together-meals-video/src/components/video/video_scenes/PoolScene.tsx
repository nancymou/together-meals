import { motion } from 'framer-motion';
import { Activity, Baby, Home, Check } from 'lucide-react';
import { C, Eyebrow, ease, useSteps } from './shared';

export function PoolScene() {
  const step = useSteps([700, 1500, 2100]);
  const count = step >= 3 ? 13 : 14;
  return (
    <motion.div className="absolute inset-0" style={{ background: `radial-gradient(55% 50% at 15% 0%, hsl(42 92% 62% / .22), transparent 70%), ${C.plum}`, color: C.cream }}
      initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: 'circle(80% at 50% 50%)' }} exit={{ x: '100%' }} transition={{ duration: 0.75, ease }}>
      <div className="absolute" style={{ left: '7vw', top: '16vh', width: '40vw' }}>
        <Eyebrow color={C.gold}>Three — the nurse</Eyebrow>
        <h2 className="serif" style={{ fontSize: '7.6vh', lineHeight: 1, marginTop: '2vh' }}>For whoever has <span className="italic" style={{ color: C.gold }}>no one.</span></h2>
        <p style={{ fontSize: '2vh', letterSpacing: '0.2em', textTransform: 'uppercase', opacity: 0.7, marginTop: '6vh' }}>Hospital pool available</p>
        <div className="flex items-baseline" style={{ gap: '2vh' }}>
          <motion.span key={count} className="serif" style={{ fontSize: '22vh', lineHeight: 1, color: C.gold }} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease }}>{count}</motion.span>
          <span style={{ fontSize: '3vh', opacity: 0.8 }}>meals ready</span>
        </div>
      </div>
      <div className="absolute" style={{ right: '6vw', top: '14vh', width: '40vw' }}>
        {[{ l: 'ICU', s: 'Family keeping vigil in intensive care', I: Activity }, { l: 'NICU', s: 'Parents staying bedside with a newborn', I: Baby }, { l: 'Homeless', s: 'Unaccompanied or housing-insecure caregiver', I: Home }].map(({ l, s, I }, i) => {
          const on = l === 'ICU' && step >= 1;
          return (
            <motion.div key={l} className="flex items-center" style={{ gap: '2vh', borderRadius: 18, padding: '2vh', marginBottom: '1.4vh', background: on ? C.card : 'hsl(36 60% 94% / .08)', color: on ? C.ink : C.cream, border: `2px solid ${on ? C.tomato : 'hsl(36 60% 94% / .15)'}` }}
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1, duration: 0.5, ease }}>
              <div className="grid place-items-center" style={{ width: '5vh', height: '5vh', borderRadius: 12, background: on ? C.tomato : 'hsl(36 60% 94% / .12)', color: C.cream }}><I style={{ width: '2.6vh' }} /></div>
              <div><p style={{ fontWeight: 700, fontSize: '2.4vh' }}>{l}</p><p style={{ fontSize: '1.7vh', opacity: 0.7 }}>{s}</p></div>
            </motion.div>
          );
        })}
        {step >= 2 && (
          <motion.div style={{ marginTop: '2vh', borderRadius: 20, border: `2px dashed ${C.gold}`, background: 'hsl(42 92% 62% / .16)', padding: '2.4vh 3vh' }}
            initial={{ scale: 1.25, opacity: 0, rotate: -3 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
            <p className="flex items-center serif" style={{ gap: '1.2vh', fontSize: '3vh' }}><Check style={{ width: '3vh', color: C.gold }} /> Meal code ready.</p>
            <p className="mono" style={{ fontSize: '5vh', fontWeight: 700, letterSpacing: '0.14em', color: C.gold, marginTop: '0.6vh' }}>FTN-3RQ7D</p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
