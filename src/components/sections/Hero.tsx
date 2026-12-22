import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { DoorLight } from '@/components/ui/DoorLight'
import { Office, PocketWall } from './Office'
import styles from './Hero.module.css'

/** Shares of the scroll at which the doors start to move and stand fully open.
    Before that, only the name; the welcome lights up on the way. */
const OPEN_FROM = 0.15
const OPEN_AT = 0.72

/**
 * Closed office doors fill the first screen. Scrolling, or the round button at
 * the bottom, swings them open and walks into the office behind them.
 */
export function Hero() {
  const reduced = useReducedMotion()
  const wrapRef = useRef<HTMLElement>(null)
  const walk = useRef<{ stop: () => void } | null>(null)

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ['start start', 'end end'] })
  const open = useTransform(scrollYProgress, [OPEN_FROM, OPEN_AT], [0, 1])
  const [lit, setLit] = useState(false)
  useMotionValueEvent(open, 'change', (v) => setLit(v > 0.9))

  // Heavy doors: slow to start, then they carry themselves.
  const swing = useTransform(open, (v) => (reduced ? 0 : 108 * (v < 0 ? 0 : v * v * (3 - 2 * v))))
  const leftSwing = useTransform(swing, (d) => -d)
  const doorsScale = useTransform(open, [0, 1], [1, reduced ? 1 : 1.35])
  const doorsOpacity = useTransform(open, reduced ? [0.3, 0.6] : [0.86, 1], [1, 0])
  const doorsVisible = useTransform(open, (v): 'visible' | 'hidden' => (v >= 1 ? 'hidden' : 'visible'))
  const lightOpacity = useTransform(open, [0.08, 0.32], [1, 0])
  // Written as functions on purpose: given plain ranges, Framer hands these to a
  // native scroll timeline, which brought the button back at the end of the scroll.
  const welcome = useTransform(scrollYProgress, (v) => Math.min(1, Math.max(0, (v - 0.015) / 0.085)))
  const cueOpacity = useTransform(scrollYProgress, (v) => Math.max(0, 1 - v / 0.08))
  const cueVisible = useTransform(scrollYProgress, (v): 'visible' | 'hidden' => (v > 0.08 ? 'hidden' : 'visible'))
  const bloom = useTransform(open, [0, 0.22, 0.56], [0.9, 0.7, 0])
  // The camera pulls back while the doors open, then rests on the whole room.
  const roomScale = useTransform(open, [0, 1], [reduced ? 1 : 1.22, 1])

  const stepInside = () => {
    const wrap = wrapRef.current
    if (!wrap) return
    const top = wrap.offsetTop + (wrap.offsetHeight - window.innerHeight) * (OPEN_AT + 0.08)
    if (reduced) {
      window.scrollTo({ top, behavior: 'instant' })
      return
    }
    walk.current = animate(window.scrollY, top, {
      duration: 3.6,
      ease: [0.4, 0, 0.3, 1],
      onUpdate: (v) => window.scrollTo({ top: v, behavior: 'instant' }),
    })
  }

  // The visitor's own scrolling always wins over the walk.
  useEffect(() => {
    const stop = () => walk.current?.stop()
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
  }, [])

  return (
    <>
      <section id="hero" ref={wrapRef} className={styles.wrap} aria-labelledby="hero-heading">
        <div id="office" className={styles.officeAnchor} />
        <div className={styles.stage}>
          <motion.div className={styles.room} style={{ scale: roomScale }}>
            <Office lit={lit} />
          </motion.div>
          <motion.div className={styles.bloom} style={{ opacity: bloom }} aria-hidden="true" />

          <motion.div
            className={styles.doors}
            style={{ scale: doorsScale, opacity: doorsOpacity, visibility: doorsVisible }}
          >
            <h1 id="hero-heading" className="sr-only">
              Martin Atanasov, developer of web, mobile and desktop products
            </h1>
            <motion.div className={`${styles.leaf} ${styles.left}`} style={{ rotateY: leftSwing }}>
              <img src="/door-left.webp" alt="" draggable={false} />
              <span className={styles.gold} aria-hidden="true">
                Martin
              </span>
              <motion.span className={`${styles.gold} ${styles.welcome}`} style={{ opacity: welcome }} aria-hidden="true">
                Welcome to
              </motion.span>
            </motion.div>
            <motion.div className={`${styles.leaf} ${styles.right}`} style={{ rotateY: swing }}>
              <img src="/door-right.webp" alt="" draggable={false} />
              <span className={styles.gold} aria-hidden="true">
                Atanasov
              </span>
              <motion.span className={`${styles.gold} ${styles.welcome}`} style={{ opacity: welcome }} aria-hidden="true">
                my office
              </motion.span>
            </motion.div>
            <motion.div className={styles.light} style={{ opacity: lightOpacity }}>
              <DoorLight className={styles.canvas} open={open} still={reduced} />
            </motion.div>
          </motion.div>

          <motion.button
            type="button"
            className={styles.cue}
            style={{ opacity: cueOpacity, visibility: cueVisible }}
            onClick={stepInside}
            aria-label="Open the doors and step into my office"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </motion.button>
        </div>
      </section>

      <div className={styles.threshold}>
        <PocketWall />
      </div>
    </>
  )
}
