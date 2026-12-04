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
    ogImageAlt: 'A quiet San Telmo street after the rain, at blue hour',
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
    ogImageAlt: 'Una calle tranquila de San Telmo después de la lluvia, a la hora azul',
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
