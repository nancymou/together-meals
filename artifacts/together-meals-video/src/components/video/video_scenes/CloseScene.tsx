import { motion } from 'framer-motion';
import { C, ease, useSteps } from './shared';

export function CloseScene() {
  const step = useSteps([1300, 3300]);
  return (
    <motion.div className="absolute inset-0 grid place-items-center" style={{ background: C.plum, color: C.cream }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
      <motion.div className="absolute" style={{ width: '120vh', height: '120vh', borderRadius: 999, background: 'radial-gradient(circle, hsl(42 92% 62% / .45), transparent 65%)', top: '-50vh', right: '-20vh' }}
        initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1.1, opacity: 1 }} transition={{ duration: 3.5, ease }} />
      <div className="relative text-center">
        <motion.h1 className="serif" style={{ fontSize: '14vh', lineHeight: 0.95, letterSpacing: '-0.03em' }}
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 1, ease }}>
          Somebody eats <span className="italic" style={{ color: C.gold }}>tonight.</span>
        </motion.h1>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={step >= 1 ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease }} style={{ marginTop: '6vh' }}>
          <p className="serif" style={{ fontSize: '4.6vh' }}>Together, <span className="italic" style={{ color: C.tomato }}>meals for Caregiver</span></p>
          <p style={{ fontSize: '2.2vh', opacity: 0.7, marginTop: '1.4vh', letterSpacing: '0.04em' }}>Made for long nights and hard waiting rooms.</p>
        </motion.div>
      </div>
      <motion.div className="absolute inset-0" style={{ background: C.plum }} initial={{ opacity: 0 }} animate={{ opacity: step >= 2 ? 1 : 0 }} transition={{ duration: 0.7 }} />
    </motion.div>
  );
}
