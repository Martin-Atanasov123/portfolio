import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { projects } from '@/data/content'
import { SiteViewer } from '@/components/ui/SiteViewer'
import type { Framed, Phase, Rect } from '@/components/ui/SiteViewer'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { easeHeavy } from '@/lib/motion'
import styles from './Office.module.css'

/** The prints inside the photographed frames, in % of public/office.webp
    (measured in scripts/hang-pictures.py, which also prints them into the photo). */
const FRAMES: { id: string; x: number; y: number; w: number; h: number }[] = [
  { id: 'uniput', x: 29.501, y: 34.524, w: 9.449, h: 10.582 },
  { id: 'nowdrop', x: 44.494, y: 32.870, w: 11.272, h: 12.235 },
  { id: 'belot', x: 61.384, y: 34.392, w: 9.859, h: 10.648 },
  { id: 'deskhub', x: 29.613, y: 52.579, w: 9.747, h: 11.111 },
  { id: 'edgestage', x: 61.310, y: 52.579, w: 9.859, h: 11.111 },
]

const pictures = FRAMES.flatMap(({ id, ...spot }) => {
  const project = projects.find((p) => p.id === id)
  const href = project?.live ?? project?.github
  if (!project?.image || !href) return []
  return [{ spot, project: { ...project, image: project.image, href } as Framed }]
})

interface View {
  project: Framed
  phase: Phase
  from: Rect | null
}

/** Sites that refuse to be embedded: fetch the page early, then navigate to it. */
const prefetched = new Set<string>()
function prefetch(href: string) {
  if (prefetched.has(href)) return
  prefetched.add(href)
  const link = document.createElement('link')
  link.rel = 'preconnect'
  link.href = new URL(href).origin
  const rules = document.createElement('script')
  rules.type = 'speculationrules'
  rules.textContent = JSON.stringify({
    prefetch: [{ source: 'list', urls: [href], eagerness: 'immediate' }],
  })
  document.head.append(link, rules)
}

/** The photographed room. Fills its parent; the pictures on the wall are links.
    `lit` switches on the sign above them and lets the light run over each one. */
export function Office({ lit }: { lit: boolean }) {
  const reduced = useReducedMotion()
  const [view, setView] = useState<View | null>(null)
  const roomRef = useRef<HTMLDivElement>(null)
  const linkRef = useRef<HTMLAnchorElement | null>(null)
  const hoverTimer = useRef(0)
  const historyLength = useRef(0)

  const px = useSpring(useMotionValue(0), { stiffness: 50, damping: 20 })
  const py = useSpring(useMotionValue(0), { stiffness: 50, damping: 20 })
  const x = useTransform(px, [-0.5, 0.5], [10, -10])
  const y = useTransform(py, [-0.5, 0.5], [6, -6])

  const opened = view !== null && view.phase !== 'warm'

  useEffect(() => {
    // Back closes an open site. It can also restore this page from cache
    // with a finished zoom still on screen.
    const onPop = (e: PopStateEvent) => {
      if (!e.state?.viewer) {
        setView((v) => (v && v.project.embeddable && v.phase !== 'warm' ? { ...v, phase: 'closing' } : v))
      }
    }
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setView(null)
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('pageshow', onShow)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('pageshow', onShow)
    }
  }, [])

  // Runs after the viewer has cleaned up, when the page can take focus again.
  useEffect(() => {
    if (opened) return
    linkRef.current?.focus({ preventScroll: true })
    linkRef.current = null
  }, [opened])

  const requestClose = useCallback(() => {
    // Undo our history entry, unless the visitor clicked around inside the site.
    if (history.state?.viewer && history.length === historyLength.current) history.back()
    else setView((v) => v && { ...v, phase: 'closing' })
  }, [])

  const warmUp = (project: Framed) => {
    window.clearTimeout(hoverTimer.current)
    if (!project.embeddable) {
      prefetch(project.href)
      return
    }
    hoverTimer.current = window.setTimeout(() => {
      setView((v) =>
        v && (v.phase !== 'warm' || v.project.id === project.id)
          ? v
          : { project, phase: 'warm', from: null },
      )
    }, 60)
  }

  const coolDown = () => {
    window.clearTimeout(hoverTimer.current)
    px.set(0)
    py.set(0)
    setView((v) => (v?.phase === 'warm' ? null : v))
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !roomRef.current) return
    const r = roomRef.current.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width - 0.5)
    py.set((e.clientY - r.top) / r.height - 0.5)
  }

  const enter = (e: MouseEvent<HTMLAnchorElement>, project: Framed) => {
    // New-tab clicks and reduced motion keep plain link behaviour.
    if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const img = e.currentTarget.querySelector('img')
    if (opened || !img) return
    window.clearTimeout(hoverTimer.current)
    linkRef.current = e.currentTarget
    const { left, top, width, height } = img.getBoundingClientRect()
    setView({ project, phase: 'opening', from: { left, top, width, height } })
    if (project.embeddable) {
      history.pushState({ viewer: project.id }, '')
      historyLength.current = history.length
    } else {
      // The page loads while the picture is still growing.
      window.setTimeout(() => window.location.assign(project.href), 350)
    }
  }

  const spot = opened ? pictures.find((p) => p.project.id === view.project.id)?.spot : undefined

  const link = (project: Framed, className: string) => (
    <a
      href={project.href}
      className={className}
      onClick={(e) => enter(e, project)}
      onPointerEnter={() => warmUp(project)}
      onFocus={() => warmUp(project)}
      aria-label={`Open ${project.title}`}
    >
      <span className={styles.sheet}>
        <img
          src={project.image.src}
          width={project.image.width}
          height={project.image.height}
          alt=""
          loading="lazy"
          draggable={false}
        />
      </span>
      <span className={styles.name}>{project.title}</span>
    </a>
  )

  return (
    <>
      <div ref={roomRef} className={styles.room} onPointerMove={onPointerMove} onPointerLeave={coolDown}>
        <motion.div className={styles.parallax} style={{ x, y }}>
          <motion.div
            className={`${styles.scene} ${lit ? styles.lit : ''}`}
            style={spot && { originX: (spot.x + spot.w / 2) / 100, originY: (spot.y + spot.h / 2) / 100 }}
            animate={{ scale: spot && view?.phase !== 'closing' ? 1.35 : 1 }}
            transition={{ duration: 0.55, ease: easeHeavy }}
          >
            <img
              src="/office.webp"
              width={2560}
              height={1440}
              className={styles.photo}
              alt="Martin smiling at his desk with open arms, his projects framed on the wall behind him"
              draggable={false}
            />
            <span className={styles.lampGlow} aria-hidden="true" />
            <div className={styles.sign}>
              <h2>Every frame is a real project</h2>
              <p>I designed and built them all. Open any one.</p>
            </div>
            <span className={styles.dim} aria-hidden="true" />
            <ul className={styles.pictures} role="list">
              {pictures.map(({ project, spot: s }, i) => (
                <li
                  key={project.id}
                  className={styles.hook}
                  style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, '--i': i } as CSSProperties}
                >
                  {link(project, styles.frame)}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </div>
      {view &&
        createPortal(
          view.project.embeddable ? (
            <SiteViewer
              key={view.project.id}
              project={view.project}
              phase={view.phase}
              from={view.from}
              onOpened={() => setView((v) => (v?.phase === 'opening' ? { ...v, phase: 'open' } : v))}
              onClosed={() => setView(null)}
              onRequestClose={requestClose}
            />
          ) : (
            view.from && (
              <motion.img
                src={view.project.image.src}
                alt={`Opening ${view.project.title}`}
                className={styles.leaving}
                initial={view.from}
                animate={{ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }}
                transition={{ duration: 0.55, ease: easeHeavy }}
              />
            )
          ),
          document.body,
        )}
    </>
  )
}

/** Phones only see the middle of the photo, so every project is listed below it. */
export function PocketWall() {
  return (
    <ul className={styles.pocketWall} role="list">
      {pictures.map(({ project }) => (
        <li key={project.id}>
          <a href={project.href} className={styles.pocketFrame}>
            <span>
              <img src={project.image.src} alt="" width={project.image.width} height={project.image.height} loading="lazy" />
            </span>
            {project.title}
          </a>
        </li>
      ))}
    </ul>
  )
}
