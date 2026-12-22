import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { projects } from '@/data/content'
import { SectionReveal } from '@/components/ui/SectionReveal'
import { SiteViewer } from '@/components/ui/SiteViewer'
import type { Framed, Phase, Rect } from '@/components/ui/SiteViewer'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { easeHeavy } from '@/lib/motion'
import styles from './Office.module.css'

/** The blank sheets inside the photographed frames, in % of public/office.webp. */
const FRAMES: { id: string; x: number; y: number; w: number; h: number }[] = [
  { id: 'nowdrop', x: 39.909, y: 7.708, w: 20.313, h: 18.646 },
  { id: 'uniput', x: 15.755, y: 10.417, w: 15.365, h: 16.25 },
  { id: 'belot', x: 69.466, y: 10.417, w: 16.471, h: 16.25 },
  { id: 'deskhub', x: 16.732, y: 36.458, w: 15.625, h: 16.25 },
  { id: 'edgestage', x: 68.294, y: 36.458, w: 16.667, h: 16.354 },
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

export function Office() {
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

  return (
    <section id="office" className={styles.office} aria-labelledby="office-heading">
      <div className="container">
        <SectionReveal variant="heading">
          <h2 id="office-heading" className="section-title">
            Step into <span className="accent-word">my office</span>
          </h2>
          <p className="section-subtitle">
            Other people hang diplomas. I hang the things I've shipped. Pick a frame and walk
            straight in.
          </p>
        </SectionReveal>
      </div>

      <div
        ref={roomRef}
        className={styles.room}
        onPointerMove={onPointerMove}
        onPointerLeave={coolDown}
      >
        <motion.div className={styles.parallax} style={{ x, y }}>
          <motion.div
            className={styles.scene}
            style={spot && { originX: (spot.x + spot.w / 2) / 100, originY: (spot.y + spot.h / 2) / 100 }}
            animate={{ scale: spot && view?.phase !== 'closing' ? 1.35 : 1 }}
            transition={{ duration: 0.55, ease: easeHeavy }}
          >
            <picture>
              <source media="(max-width: 767px)" srcSet="/office-mobile.webp" width={1080} height={715} />
              <img
                src="/office.webp"
                width={1536}
                height={960}
                className={styles.photo}
                alt="Martin at his desk with open arms, his projects framed on the wall behind him"
                loading="lazy"
                draggable={false}
              />
            </picture>
            <span className={styles.lampGlow} aria-hidden="true" />

            <ul className={styles.pictures} role="list">
              {pictures.map(({ project, spot: s }) => (
                <li
                  key={project.id}
                  className={styles.hook}
                  style={
                    {
                      '--x': `${s.x}%`,
                      '--y': `${s.y}%`,
                      '--w': `${s.w}%`,
                      '--h': `${s.h}%`,
                    } as CSSProperties
                  }
                >
                  <a
                    href={project.href}
                    className={styles.frame}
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
    </section>
  )
}
