import { motion } from 'framer-motion';
import { Check, CheckCircle2, Ticket } from 'lucide-react';
import { C, Eyebrow, ease, useSteps } from './shared';

const CODE = 'FTN-8K4P2';

export function CounterScene() {
  const typed = useSteps([500, 650, 800, 950, 1100, 1250, 1400, 1550, 1700]);
  const step = useSteps([2000, 3100, 3500]);
  return (
    <motion.div className="absolute inset-0" style={{ background: `radial-gradient(60% 50% at 80% 0%, hsl(42 92% 70% / .5), transparent 70%), ${C.cream}`, color: C.ink }}
      initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.75, ease }}>
      <div className="absolute" style={{ left: '7vw', top: '28vh', width: '36vw' }}>
        <Eyebrow>Four — the cafeteria</Eyebrow>
        <h2 className="serif" style={{ fontSize: '8.5vh', lineHeight: 0.98, marginTop: '2.5vh' }}>Check a code, serve a <span className="italic" style={{ color: C.tomato }}>warm meal.</span></h2>
      </div>
      <motion.div className="absolute" style={{ right: '6vw', top: '10vh', width: '46vw', background: C.card, borderRadius: 28, border: `1px solid ${C.border}`, padding: '4vh', boxShadow: '0 40px 90px -40px hsl(340 35% 16% / .5)' }}
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15, duration: 0.8, ease }}>
        <div className="flex items-center" style={{ gap: '1.6vh' }}>
          <div className="grid place-items-center" style={{ width: '5.4vh', height: '5.4vh', borderRadius: 14, background: 'hsl(12 78% 52% / .12)', color: C.tomato }}><Ticket style={{ width: '2.6vh' }} /></div>
          <p className="serif" style={{ fontSize: '3.4vh' }}>Validate meal code</p>
        </div>
        <div className="mono" style={{ marginTop: '2.4vh', border: `2px solid ${typed > 0 ? C.tomato : C.border}`, borderRadius: 16, padding: '1.8vh 2.4vh', fontSize: '3.6vh', letterSpacing: '0.14em', minHeight: '8vh' }}>
          {CODE.slice(0, typed)}<span style={{ opacity: typed < 9 ? 1 : 0, color: C.tomato }}>|</span>
        </div>
        {step >= 1 && (
          <motion.div style={{ marginTop: '2.4vh', borderRadius: 18, border: '2px dashed hsl(12 78% 52% / .45)', background: 'hsl(12 78% 52% / .04)', padding: '2.4vh' }}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
            <div className="flex justify-between items-center">
              <span className="flex items-center" style={{ gap: '0.8vh', borderRadius: 99, padding: '0.6vh 1.6vh', background: 'hsl(152 60% 32% / .14)', color: C.green, fontWeight: 700, fontSize: '1.7vh', letterSpacing: '0.1em' }}><CheckCircle2 style={{ width: '2vh' }} /> VALID CODE</span>
              <span style={{ fontSize: '1.8vh', color: C.muted }}>Caregiver gift</span>
            </div>
            <div className="flex justify-between items-baseline" style={{ marginTop: '1.4vh' }}>
              <span className="mono" style={{ fontSize: '4vh', fontWeight: 700, letterSpacing: '0.12em' }}>{CODE}</span>
              <span style={{ fontWeight: 600, fontSize: '2.1vh' }}>{step >= 2 ? '0' : '1'} of 1 meal remaining</span>
            </div>
            <div style={{ marginTop: '1.4vh', borderRadius: 12, background: 'hsl(42 92% 62% / .3)', padding: '1.4vh 1.8vh' }}>
              <p style={{ fontSize: '1.4vh', letterSpacing: '0.16em', color: C.muted, fontWeight: 700 }}>NOTE FROM DONOR</p>
              <p className="serif italic" style={{ fontSize: '2.2vh' }}>"Thinking of you. Go grab a hot meal on me."</p>
            </div>
          </motion.div>
        )}
        <motion.div className="flex items-center justify-between" style={{ marginTop: '2.4vh', borderRadius: 18, background: step >= 2 ? C.green : C.tomato, color: C.card, padding: '2.2vh 3vh', fontWeight: 700, fontSize: '2.5vh', transition: 'background .4s' }}
          animate={step >= 2 ? { scale: [1, 0.95, 1] } : {}} transition={{ duration: 0.3 }}>
          <span className="flex items-center" style={{ gap: '1vh' }}><Check style={{ width: '2.6vh' }} /> {step >= 2 ? 'Meal marked redeemed!' : 'Mark redeemed'}</span>
          <span style={{ borderRadius: 99, background: 'hsl(0 0% 100% / .18)', padding: '0.4vh 1.6vh', fontSize: '1.8vh' }}>1 meal</span>
        </motion.div>
      </motion.div>
      {step >= 3 && (
        <motion.div className="absolute grid place-items-center" style={{ left: '30vw', top: '62vh', width: '18vh', height: '18vh', borderRadius: 999, background: C.tomato, color: C.card }}
          initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }}>
          <Check style={{ width: '9vh', height: '9vh' }} strokeWidth={3} />
        </motion.div>
      )}
    </motion.div>
  );
}
