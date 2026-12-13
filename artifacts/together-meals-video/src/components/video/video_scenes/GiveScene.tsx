import { motion } from 'framer-motion';
import { HandHeart, Building2, Lock, Minus, Plus, Phone } from 'lucide-react';
import { C, Eyebrow, ease, useSteps } from './shared';

export function GiveScene() {
  const step = useSteps([900, 1800, 2500, 3200, 4300]);
  const meals = step >= 4 ? 7 : step >= 3 ? 3 : 1;
  return (
    <motion.div className="absolute inset-0" style={{ background: `radial-gradient(60% 55% at 82% 0%, hsl(42 92% 70% / .55), transparent 70%), ${C.cream}`, perspective: 1400 }}
      initial={{ clipPath: 'inset(0 0 0 100%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} exit={{ y: '-100%' }} transition={{ duration: 0.8, ease }}>
      <div className="absolute" style={{ left: '7vw', top: '26vh', width: '38vw' }}>
        <Eyebrow>One — the donor</Eyebrow>
        <motion.h2 className="serif" style={{ fontSize: '9vh', lineHeight: 0.98, color: C.ink, marginTop: '2.5vh', letterSpacing: '-0.02em' }}
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.8, ease }}>
          Buy a warm meal. <span className="italic" style={{ color: C.tomato }}>$8.</span>
        </motion.h2>
        <motion.p style={{ fontSize: '2.9vh', color: C.muted, marginTop: '3vh' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
          Send it straight to their phone, or leave it with the hospital for whoever needs it.
        </motion.p>
      </div>
      <motion.div className="absolute" style={{ right: '6vw', top: '9vh', width: '44vw', background: C.card, borderRadius: 28, border: `1px solid ${C.border}`, padding: '4vh', boxShadow: '0 40px 90px -40px hsl(340 35% 16% / .5)' }}
        initial={{ rotateY: -22, x: 120, opacity: 0 }} animate={{ rotateY: 0, x: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 1, ease }}>
        <div className="grid grid-cols-2" style={{ gap: '1.6vh' }}>
          {[{ I: HandHeart, t: 'Send to a caregiver', s: 'Someone you know, by phone', on: step >= 1 }, { I: Building2, t: 'Give to the hospital pool', s: 'Whoever needs it next', on: false }].map(({ I, t, s, on }) => (
            <div key={t} style={{ borderRadius: 18, padding: '2vh', border: `2px solid ${on ? C.tomato : C.border}`, background: on ? 'hsl(12 78% 52% / .1)' : 'transparent', transition: 'all .4s' }}>
              <I style={{ width: '3.2vh', height: '3.2vh', color: on ? C.tomato : C.muted }} />
              <p style={{ fontWeight: 700, fontSize: '2.2vh', marginTop: '1vh' }}>{t}</p>
              <p style={{ fontSize: '1.8vh', color: C.muted }}>{s}</p>
            </div>
          ))}
        </div>
        <motion.div className="flex items-center mono" style={{ gap: '1.5vh', marginTop: '2.5vh', border: `2px solid ${step >= 2 ? C.tomato : C.border}`, borderRadius: 14, padding: '1.6vh 2vh', fontSize: '2.4vh' }}>
          <Phone style={{ width: '2.2vh', color: C.muted }} />
          <span>{step >= 2 ? '(555) 234-8910' : ''}</span>
          {step < 2 && <span style={{ color: C.muted }}>(555) 204-7731</span>}
        </motion.div>
        <div className="flex items-center" style={{ gap: '2.5vh', marginTop: '2.5vh' }}>
          <div className="grid place-items-center" style={{ width: '6vh', height: '6vh', borderRadius: 99, border: `2px solid ${C.border}` }}><Minus style={{ width: '2vh' }} /></div>
          <motion.span key={meals} className="serif" style={{ fontSize: '8vh', width: '8vh', textAlign: 'center' }} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{meals}</motion.span>
          <div className="grid place-items-center" style={{ width: '6vh', height: '6vh', borderRadius: 99, border: `2px solid ${step >= 3 ? C.tomato : C.border}` }}><Plus style={{ width: '2vh' }} /></div>
          <span style={{ color: C.muted, fontSize: '2.2vh' }}>× $8 a meal</span>
        </div>
        <div className="flex" style={{ gap: '1vh', marginTop: '1.5vh' }}>
          {[['A meal', 1], ['A day', 3], ['A week', 7], ['Two weeks', 14]].map(([l, n]) => (
            <span key={l} style={{ borderRadius: 99, padding: '0.6vh 1.8vh', fontSize: '1.9vh', border: `1px solid ${meals === n ? C.plum : C.border}`, background: meals === n ? C.plum : 'transparent', color: meals === n ? C.cream : C.ink, transition: 'all .3s' }}>{l}</span>
          ))}
        </div>
        <motion.div className="flex items-center justify-between" style={{ marginTop: '3vh', borderRadius: 18, background: C.tomato, color: C.card, padding: '2.4vh 3vh', fontWeight: 700, fontSize: '2.6vh' }}
          animate={step >= 5 ? { scale: [1, 0.96, 1] } : {}} transition={{ duration: 0.35 }}>
          <span className="flex items-center" style={{ gap: '1vh' }}><Lock style={{ width: '2.4vh' }} /> Pay</span>
          <motion.span key={meals} className="serif" style={{ fontSize: '3.6vh' }} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>${meals * 8}.00</motion.span>
        </motion.div>
      </motion.div>
      {step >= 5 && (
        <motion.div className="absolute mono" style={{ right: '20vw', top: '80vh', background: C.ink, color: C.gold, borderRadius: 12, padding: '1.2vh 2.4vh', fontSize: '3vh', fontWeight: 700, letterSpacing: '0.08em' }}
          initial={{ scale: 0.4, opacity: 0, y: 0 }} animate={{ scale: 1.1, opacity: 1, y: '3vh', x: '8vw' }} transition={{ duration: 0.9, ease }}>
          FTN-8K4P2
        </motion.div>
      )}
    </motion.div>
  );
}
