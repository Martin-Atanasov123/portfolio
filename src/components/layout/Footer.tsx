import { navLinks } from '@/data/content'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>© {new Date().getFullYear()} Martin Atanasov</p>
        <nav aria-label="Footer">
          <ul className={styles.links} role="list">
            {[{ label: 'Office', href: '#office' }, ...navLinks].map(({ label, href }) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
