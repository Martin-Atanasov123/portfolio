export interface Project {
  id: string
  title: string
  description: string
  tags: string[]
  github?: string
  live?: string
  /** Google Play listing */
  play?: string
  /** The live site allows being shown inside the portfolio */
  embeddable?: boolean
  status?: 'Live' | 'On Google Play' | 'Open source' | 'In development'
  /** Home-screen capture, served from public/ */
  image?: { src: string; width: number; height: number }
}

export interface SkillCategory {
  label: string
  /** Shown under the label when no single project proves the row */
  note?: string
  /** Project ids that prove it */
  usedIn: string[]
  skills: { name: string; icon: string }[]
}

export interface Fact {
  icon: string
  label: string
}

export const projects: Project[] = [
  {
    id: 'nowdrop',
    title: 'Nowdrop',
    description:
      'AirDrop-style sharing for people who mix devices. Files, links, text and the clipboard move between Android, Mac and Windows over your own Wi-Fi, encrypted, with no account and no cloud. Three native apps speak one wire protocol I designed, and the Android app is out on Google Play.',
    tags: ['Kotlin', 'Compose', 'Swift', 'Protocol design'],
    live: 'https://nowdrop.netlify.app/',
    embeddable: true,
    play: 'https://play.google.com/store/apps/details?id=app.nowdrop.android',
    status: 'On Google Play',
    image: { src: '/projects/nowdrop.webp', width: 1600, height: 935 },
  },
  {
    id: 'uniput',
    title: 'UniPut',
    description:
      'The admissions guide Bulgarian students were missing. It works out your exact score with the official formula for each specialty, matches you to careers with a RIASEC test, and puts universities, deadlines and dormitories in one free place.',
    tags: ['React', 'Vite', 'Supabase', 'PostgreSQL', 'Tailwind'],
    github: 'https://github.com/Martin-Atanasov123/Uni-put',
    live: 'https://uniput.eu/',
    status: 'Live',
    image: { src: '/projects/uniput.webp', width: 1600, height: 1000 },
  },
  {
    id: 'deskhub',
    title: 'DeskHub',
    description:
      'Turns any old phone into a live dashboard for your PC: AI usage, system stats, media, weather and shortcut buttons. Scan a QR code and it runs in the browser, with no app, cable or root. My fork of zacharyinserra/deskhub adds the phone display, pairing, power saving and Home editor.',
    tags: ['Python', 'Web server', 'Windows', 'Open source'],
    github: 'https://github.com/Martin-Atanasov123/deskhub-a10',
    status: 'Open source',
    image: { src: '/projects/deskhub.webp', width: 900, height: 540 },
  },
  {
    id: 'belot',
    title: 'Le Salon de Belot',
    description:
      'Real-time Bulgarian Belot for four, with friends or against bots. The server owns every rule and hides every other hand, so nobody can cheat from the browser. The rules engine is pure TypeScript, backed by 102 unit tests.',
    tags: ['TypeScript', 'React', 'Fastify', 'Socket.IO', 'Docker'],
    github: 'https://github.com/Martin-Atanasov123/belot',
    live: 'https://belote1.netlify.app/',
    embeddable: true,
    status: 'Live',
    image: { src: '/projects/belot.webp', width: 1600, height: 1000 },
  },
  {
    id: 'edgestage',
    title: 'EdgeStage',
    description:
      'A Stage Manager-style window switcher for Windows. Rest the mouse on the screen edge and every open window appears as a live preview; click one and it grows into place. Includes an Exposé view and full keyboard control.',
    tags: ['C#', '.NET 10', 'Windows DWM', 'CI'],
    github: 'https://github.com/Martin-Atanasov123/EdgeStage',
    status: 'Open source',
    image: { src: '/projects/edgestage.webp', width: 1600, height: 860 },
  },
  {
    id: 'voice-to-text',
    title: 'Voice to Text',
    description:
      'Hold CapsLock, speak, release: clean text lands in whatever app you are using. Whisper transcribes and a local language model tidies up, in Bulgarian and English, entirely offline. It also rewrites, translates and summarises selected text.',
    tags: ['Python', 'Whisper', 'Ollama', 'Local AI'],
    github: 'https://github.com/Martin-Atanasov123/Voice-to-text',
    status: 'In development',
  },
  {
    id: 'focuslens',
    title: 'FocusLens',
    description:
      'A privacy-first screen-time tracker that keeps every byte on your own machine. A desktop agent logs activity to local SQLite, paired with a Chrome extension and a companion mobile app, with no cloud and no accounts.',
    tags: ['TypeScript', 'Chrome Extension', 'SQLite', 'Kotlin'],
    github: 'https://github.com/Martin-Atanasov123/FocusLens',
    status: 'In development',
  },
]

export const skillCategories: SkillCategory[] = [
  {
    label: 'AI-driven development',
    note: 'Most of my projects were built this way, and I have a lot of hours in it.',
    usedIn: [],
    skills: [
      { name: 'Claude Code', icon: 'claude' },
      { name: 'Codex', icon: 'codex' },
      { name: 'Git', icon: 'git' },
      { name: 'Figma', icon: 'figma' },
      { name: 'Vitest', icon: 'vitest' },
    ],
  },
  {
    label: 'Web',
    usedIn: ['uniput', 'belot'],
    skills: [
      { name: 'TypeScript', icon: 'ts' },
      { name: 'React', icon: 'react' },
      { name: 'JavaScript', icon: 'js' },
      { name: 'Next.js', icon: 'next' },
      { name: 'Vite', icon: 'vite' },
      { name: 'Framer Motion', icon: 'framer' },
      { name: 'HTML5', icon: 'html' },
      { name: 'CSS3', icon: 'css' },
      { name: 'Accessibility', icon: 'a11y' },
    ],
  },
  {
    label: 'Mobile & desktop',
    usedIn: ['nowdrop', 'edgestage', 'deskhub'],
    skills: [
      { name: 'Kotlin', icon: 'kotlin' },
      { name: 'Swift', icon: 'swift' },
      { name: 'C# / .NET', icon: 'dotnet' },
      { name: 'Python', icon: 'python' },
    ],
  },
  {
    label: 'Backend & data',
    usedIn: ['uniput', 'belot'],
    skills: [
      { name: 'Supabase', icon: 'supabase' },
      { name: 'PostgreSQL', icon: 'postgresql' },
      { name: 'Node.js', icon: 'node' },
      { name: 'Socket.IO', icon: 'socketdotio' },
      { name: 'Docker', icon: 'docker' },
    ],
  },
  {
    label: 'Exploring',
    usedIn: [],
    skills: [
      { name: 'Three.js', icon: 'three' },
      { name: 'WebGL', icon: 'webgl' },
      { name: 'Astro', icon: 'astro' },
      { name: 'Rust / WASM', icon: 'rust' },
    ],
  },
]

export const facts: Fact[] = [
  { icon: 'location', label: 'Pleven, Bulgaria' },
  { icon: 'work', label: 'Open to remote' },
  { icon: 'edu', label: 'SoftUni Graduate' },
]

export const navLinks = [
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
  { label: 'Contact', href: '#contact' },
]
