import type { Locale } from '../locales'

export type HeroStrings = {
  overline: string
  title: string
  lede: string
  cta: string
  github: string
  byline: { before: string; name: string; after: string }
  status: string
  caption: string
  sampleNote: string
  cueDesktop: string
  cueMobile: string
}

export const heroStrings = {
  en: {
    overline: 'A map journal for walks',
    title: 'Keep the places that stay with you.',
    lede: 'A map journal for your everyday walks and the little discoveries you want to remember.',
    cta: 'Try Wandr',
    github: 'Read the code on GitHub',
    byline: { before: 'An independent project by ', name: 'Juan Morales', after: '.' },
    status: 'Early build, in the open',
    caption: 'Imagined after San Telmo, Buenos Aires',
    sampleNote: 'Sample walk · illustration',
    cueDesktop: 'Take a walk through the page',
    cueMobile: 'How it works',
  },
  es: {
    overline: 'Un diario de mapas para caminar',
    title: 'Guarda los lugares que se quedan contigo.',
    lede: 'Un diario de mapas para tus caminatas y esos pequeños descubrimientos que quieres recordar.',
    cta: 'Prueba Wandr',
    github: 'Mira el código en GitHub',
    byline: { before: 'Un proyecto independiente de ', name: 'Juan Morales', after: '.' },
    status: 'Primera versión, hecha a la vista',
    caption: 'Imaginado a partir de San Telmo, Buenos Aires',
    sampleNote: 'Caminata de ejemplo · ilustración',
    cueDesktop: 'Da un paseo por la página',
    cueMobile: 'Cómo funciona',
  },
} satisfies Record<Locale, HeroStrings>
