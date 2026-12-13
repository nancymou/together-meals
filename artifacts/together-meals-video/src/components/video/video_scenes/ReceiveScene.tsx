import { motion } from 'framer-motion';
import { ChevronLeft, Video } from 'lucide-react';
import { C, Eyebrow, ease, useSteps } from './shared';

const MSG = 'Thinking of you. Go grab a hot meal on me.';

export function ReceiveScene() {
  const step = useSteps([1000, 2200, 3200]);
  return (
    <motion.div className="absolute inset-0" style={{ background: `radial-gradient(50% 60% at 50% 100%, hsl(42 92% 70% / .5), transparent 70%), ${C.cream}` }}
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ duration: 0.8, ease }}>
      <div className="absolute" style={{ left: '7vw', top: '30vh', width: '30vw' }}>
        <Eyebrow>Two — the caregiver</Eyebrow>
        <h2 className="serif" style={{ fontSize: '8.5vh', lineHeight: 0.98, marginTop: '2.5vh', color: C.ink }}>
          A text, <span className="italic" style={{ color: C.tomato }}>out of nowhere.</span>
        </h2>
      </div>
      <motion.div className="absolute" style={{ left: '50%', top: '7vh', width: '42vh', marginLeft: '-21vh', borderRadius: '6vh', background: 'linear-gradient(#3a3a3d,#1c1c1e)', padding: '0.4vh', boxShadow: '0 50px 90px -30px hsl(340 35% 16% / .6)' }}
        initial={{ y: '60vh', rotate: 6 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: 0.2, duration: 1.1, ease }}>
        <div style={{ background: '#09090b', borderRadius: '5.6vh', padding: '1.2vh' }}>
          <div style={{ background: '#fbfbfc', borderRadius: '4.6vh', height: '78vh', overflow: 'hidden', fontFamily: '-apple-system, "Figtree", sans-serif', color: '#111' }}>
            <div className="flex justify-between items-center" style={{ padding: '1.6vh 3vh 0.6vh', fontSize: '1.7vh', fontWeight: 600, background: '#f4f4f6' }}>
              <span>11:52</span><span style={{ width: '11vh', height: '3vh', borderRadius: 99, background: '#000' }} /><span>100%</span>
            </div>
            <div className="flex items-center justify-between" style={{ padding: '0.6vh 1.6vh 1.4vh', background: '#f4f4f6', borderBottom: '1px solid #ddd' }}>
              <ChevronLeft style={{ color: '#007aff', width: '3vh' }} />
              <div className="flex flex-col items-center">
                <div className="grid place-items-center" style={{ width: '5vh', height: '5vh', borderRadius: 99, background: 'linear-gradient(#d95f43,#b5442c)', color: '#fff', fontWeight: 600, fontSize: '1.9vh' }}>TM</div>
                <span style={{ fontSize: '1.5vh', marginTop: '0.4vh' }}>Together Meals</span>
              </div>
              <Video style={{ color: '#007aff', width: '2.6vh' }} />
            </div>
            <p style={{ textAlign: 'center', color: '#8e8e93', fontSize: '1.4vh', marginTop: '2vh' }}>Text Message · SMS<br />Today 11:52 PM</p>
            {step >= 1 && (
              <motion.div style={{ margin: '1.6vh 1.8vh', background: '#e9e9eb', borderRadius: '2.4vh', padding: '1.6vh 1.8vh', fontSize: '1.95vh', lineHeight: 1.38, maxWidth: '90%' }}
                initial={{ opacity: 0, scale: 0.85, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
                <p>"{MSG}"</p>
                <p style={{ marginTop: '1.2vh' }}>Someone bought you a warm meal at the hospital cafeteria. Show this meal code at the register:</p>
                {step >= 2 && (
                  <motion.div className="mono flex justify-between" style={{ marginTop: '1.2vh', background: '#fff', borderRadius: 12, padding: '1vh 1.4vh', color: '#007aff', fontWeight: 700, fontSize: '2.3vh', letterSpacing: '0.06em' }}
                    initial={{ scale: 1.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
                    <span style={{ textDecoration: 'underline' }}>FTN-8K4P2</span><span style={{ color: '#636366', fontSize: '1.5vh', fontFamily: 'Figtree' }}>Copy</span>
                  </motion.div>
                )}
              </motion.div>
            )}
            {step >= 3 && <motion.p style={{ marginLeft: '2.4vh', color: '#34c759', fontSize: '1.5vh', fontWeight: 600 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>1 of 1 meal ready</motion.p>}
          </div>
        </div>
      </motion.div>
      <motion.div className="absolute" style={{ right: '6vw', top: '38vh', width: '24vw' }} initial={{ opacity: 0, x: 30 }} animate={step >= 3 ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7, ease }}>
        <p className="serif italic" style={{ fontSize: '3.4vh', color: C.ink, borderLeft: `4px solid ${C.gold}`, paddingLeft: '2vh' }}>"I didn't know who sent it."</p>
        <p style={{ fontSize: '1.9vh', color: C.muted, marginTop: '1.2vh', paddingLeft: '2.4vh' }}>Marisol, four nights in pediatric ICU</p>
      </motion.div>
    </motion.div>
  );
}
