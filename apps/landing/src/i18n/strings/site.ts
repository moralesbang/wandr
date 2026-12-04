import type { Locale } from '../locales'

export type SiteStrings = {
  title: string
  description: string
  ogImageAlt: string
  skipLink: string
  homeLabel: string
  navLabel: string
  nav: { howItWorks: string; maker: string; engineering: string; github: string }
  languageLabel: string
  languageNames: Record<Locale, string>
  pauseMotion: string
  playMotion: string
}

export const siteLinks = {
  github: 'https://github.com/moralesbang/wandr',
  signUp: 'https://wandr-journal.up.railway.app/sign-up',
} as const

export const siteStrings = {
  en: {
    title: 'Wandr — a map journal for walks',
    description:
      'A map journal for your everyday walks and the little discoveries you want to remember.',
    ogImageAlt:
      'Wandr: “Keep the places that stay with you.” beside a sample walk map of San Telmo with a route and three finds',
    skipLink: 'Skip to content',
    homeLabel: 'Wandr, home',
    navLabel: 'Main',
    nav: {
      howItWorks: 'How it works',
      maker: 'The maker',
      engineering: 'Engineering',
      github: 'GitHub',
    },
    languageLabel: 'Language',
    languageNames: { en: 'English', es: 'Español' },
    pauseMotion: 'Pause motion',
    playMotion: 'Play motion',
  },
  es: {
    title: 'Wandr — un diario de mapas para caminar',
    description:
      'Un diario de mapas para tus caminatas y esos pequeños descubrimientos que quieres recordar.',
    ogImageAlt:
      'Wandr: «Guarda los lugares que se quedan contigo.» junto a un mapa de ejemplo de una caminata por San Telmo con su ruta y tres hallazgos',
    skipLink: 'Saltar al contenido',
    homeLabel: 'Wandr, inicio',
    navLabel: 'Principal',
    nav: {
      howItWorks: 'Cómo funciona',
      maker: 'El creador',
      engineering: 'Ingeniería',
      github: 'GitHub',
    },
    languageLabel: 'Idioma',
    languageNames: { en: 'English', es: 'Español' },
    pauseMotion: 'Pausar movimiento',
    playMotion: 'Reanudar movimiento',
  },
} satisfies Record<Locale, SiteStrings>
