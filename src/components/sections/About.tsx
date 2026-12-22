import type { JSX } from 'react'
import { facts } from '@/data/content'
import { SectionReveal } from '@/components/ui/SectionReveal'
import styles from './About.module.css'


function IconLocation() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
}
function IconWork() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
}
function IconEdu() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
}

const factIcons: Record<string, JSX.Element> = {
  location: <IconLocation />,
  work: <IconWork />,
  edu: <IconEdu />,
}

export function About() {
  return (
    <section id="about" className={`section-light ${styles.about}`} aria-labelledby="about-heading">
      <div className={`container ${styles.grid}`}>
        <SectionReveal variant="image" className={styles.photoCol}>
          <div className={styles.frame}>
            <img src="/martin_snimka.webp" alt="Martin Atanasov" width={400} height={400} loading="lazy" />
          </div>
        </SectionReveal>

        <SectionReveal variant="text">
          <h2 id="about-heading" className="section-title-dark">
            I'm Martin. I build <span className="accent-word">the whole thing.</span>
          </h2>
          <div className={styles.bio}>
            <p className={styles.lead}>
              I take products from a first idea to something you can open or install: an admissions
              platform for students, a file-sharing app on Google Play, a card game with its own
              server.
            </p>
            <p>
              My edge is speed without losing the craft. Modern AI tooling is part of my daily
              workflow, so an idea becomes a polished, deployed product quickly, often with just me
              behind it.
            </p>
            <p>
              I studied at SoftUni, and I still treat every project as a reason to learn something
              new. Lately that has been a wire protocol, a rules engine and a window switcher.
            </p>
          </div>

          <ul className={styles.facts} role="list">
            {facts.map((fact) => (
              <li key={fact.label} className={styles.fact}>
                <span className={styles.factIcon}>{factIcons[fact.icon]}</span>
                {fact.label}
              </li>
            ))}
          </ul>
        </SectionReveal>
      </div>
    </section>
  )
}
