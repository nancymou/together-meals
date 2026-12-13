import { motion } from 'framer-motion';
import { C, Eyebrow, ease, useSteps } from './shared';

const WORDS = ["They", "haven't", "left", "the", "room"];

export function VigilScene() {
  const step = useSteps([300, 2600, 3800]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.plum }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ x: '-30%', opacity: 0 }} transition={{ duration: 0.8, ease }}>
      <motion.img src={`${import.meta.env.BASE_URL}images/vigil.jpg`} className="absolute inset-0 w-full h-full object-cover"
        initial={{ scale: 1.06 }} animate={{ scale: 1.2, x: '-2%' }} transition={{ duration: 6.5, ease: 'linear' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, hsl(340 38% 12% / .88) 0%, hsl(340 38% 14% / .55) 48%, transparent 80%)' }} />
      <div className="absolute" style={{ left: '7vw', top: '24vh', width: '60vw' }}>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={{ duration: 0.6 }}>
          <Eyebrow color={C.gold}>For the ones sitting bedside</Eyebrow>
        </motion.div>
        <h1 className="serif" style={{ color: C.cream, fontSize: '11vh', lineHeight: 0.95, letterSpacing: '-0.02em', marginTop: '3vh' }}>
          {WORDS.map((w, i) => (
            <motion.span key={w} className="inline-block" style={{ marginRight: '0.25em' }}
              initial={{ opacity: 0, y: '0.5em', filter: 'blur(6px)' }}
              animate={step >= 1 ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
              transition={{ delay: 0.35 + i * 0.22, duration: 0.7, ease }}>{w}</motion.span>
          ))}
          <br />
          <motion.span className="inline-block italic" style={{ color: C.tomato }}
            initial={{ opacity: 0, scale: 0.6, rotate: -4 }}
            animate={step >= 2 ? { opacity: 1, scale: 1, rotate: 0 } : {}}
            transition={{ type: 'spring', stiffness: 160, damping: 13 }}>all day.</motion.span>
        </h1>
      </div>
      <motion.div className="absolute mono" style={{ right: '6vw', top: '8vh', color: C.gold, fontSize: '2.6vh', border: `1px solid hsl(42 92% 62% / .5)`, borderRadius: 999, padding: '0.8vh 2vh' }}
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>11:48 PM · PEDIATRIC ICU</motion.div>
      <motion.p className="absolute serif italic" style={{ left: '7vw', bottom: '12vh', color: 'hsl(36 60% 94% / .85)', fontSize: '3.4vh', maxWidth: '46vw', borderLeft: `4px solid ${C.gold}`, paddingLeft: '2vh' }}
        initial={{ opacity: 0, x: -20 }} animate={step >= 3 ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7, ease }}>
        "I just remember it was still warm."
      </motion.p>
    </motion.div>
  );
}
