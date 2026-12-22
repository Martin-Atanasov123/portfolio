import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Project } from '@/data/content'
import { easeHeavy, easeOutCubic } from '@/lib/motion'
import styles from './SiteViewer.module.css'

export type Framed = Project & { image: NonNullable<Project['image']>; href: string }

export type Rect = {
  left: number
  top: number
  width: number
  height: number
}

export type Phase = 'warm' | 'opening' | 'open' | 'closing'

interface Props {
  project: Framed
  phase: Phase
  /** Where the picture hangs on the wall, in viewport px. */
  from: Rect | null
  onOpened: () => void
  onClosed: () => void
  onRequestClose: () => void
}

const BAR = 52
const ZOOM = 0.55
/** Show the site after this long even if a slow asset is still pending. */
const PATIENCE = 800

/**
 * The picture on the wall becomes the site. While `warm` (the visitor is only
 * hovering) the real page already loads in a hidden iframe; opening grows the
 * screenshot over it, then lifts the screenshot away.
 */
export function SiteViewer({ project, phase, from, onOpened, onClosed, onRequestClose }: Props) {
  const [loaded, setLoaded] = useState(false)
  const [waited, setWaited] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const visible = phase !== 'warm'
  const revealed = phase === 'open' && (loaded || waited)

  useEffect(() => {
    if (phase !== 'open') return
    closeRef.current?.focus()
    const t = window.setTimeout(() => setWaited(true), PATIENCE)
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (!visible) return
    const root = document.getElementById('root')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onRequestClose()
    root?.setAttribute('inert', '')
    document.documentElement.classList.add('viewer-open')
    window.addEventListener('keydown', onKey)
    return () => {
      root?.removeAttribute('inert')
      document.documentElement.classList.remove('viewer-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [visible, onRequestClose])

  const full = {
    left: 0,
    top: BAR,
    width: window.innerWidth,
    height: window.innerHeight - BAR,
  }

  return (
    <div
      className={`${styles.viewer} ${visible ? styles.visible : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      aria-hidden={!visible}
    >
      <iframe
        className={styles.site}
        style={{ top: BAR, visibility: phase === 'closing' ? 'hidden' : undefined }}
        src={project.href}
        title={`${project.title} live site`}
        tabIndex={visible ? 0 : -1}
        allow="clipboard-write; fullscreen"
        onLoad={() => setLoaded(true)}
      />

      {visible && from && (
        <>
          <motion.img
            src={project.image.src}
            alt=""
            className={styles.shutter}
            initial={from}
            animate={{ ...(phase === 'closing' ? from : full), opacity: revealed ? 0 : 1 }}
            transition={{
              duration: ZOOM,
              ease: easeHeavy,
              opacity: { duration: phase === 'open' ? 0.3 : 0, ease: 'linear' },
            }}
            onAnimationComplete={() => {
              if (phase === 'opening') onOpened()
              if (phase === 'closing') onClosed()
            }}
          />
          <motion.div
            className={styles.bar}
            style={{ height: BAR }}
            initial={{ y: -BAR }}
            animate={{ y: phase === 'closing' ? -BAR : 0 }}
            transition={{ duration: 0.4, ease: easeOutCubic }}
          >
            <button ref={closeRef} type="button" className={styles.action} onClick={onRequestClose}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
              Back to the office
            </button>
            <a className={styles.action} href={project.href} target="_blank" rel="noopener noreferrer">
              <span className={styles.host}>{new URL(project.href).host}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
              </svg>
              <span className="sr-only">Open in a new tab</span>
            </a>
            {!revealed && phase !== 'closing' && <span className={styles.progress} />}
          </motion.div>
        </>
      )}
    </div>
  )
}
