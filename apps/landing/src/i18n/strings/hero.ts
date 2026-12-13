import type { Locale } from '../locales'

export type HeroStrings = {
  overline: string
  title: string
  lede: string
  cta: string
  github: string
  byline: { before: string; name: string }
  status: string
  caption: string
  sampleNote: string
  cueDesktop: string
  cueMobile: string
}

export const heroStrings = {
  en: {
    overline: 'A map journal for walks',
    title: 'Keep the places that stay with you',
    lede: 'Give each walk a name and a date in your private journal. Every walk has its own map.',
    cta: 'Try Wandr',
    github: 'Read the code on GitHub',
    byline: { before: 'An independent project by ', name: 'Juan Morales' },
    status: 'Building in public',
    caption: 'Imagined after San Telmo, Buenos Aires',
    sampleNote: 'Sample walk · illustration',
    cueDesktop: 'Take a walk through the page',
    cueMobile: 'How it works',
  },
  es: {
    overline: 'Un diario de mapas para caminar',
    title: 'Guarda los lugares que se quedan contigo',
    lede: 'Ponle nombre y fecha a cada caminata en tu diario privado. Cada paseo tiene su propio mapa.',
    cta: 'Prueba Wandr',
    github: 'Mira el código en GitHub',
    byline: { before: 'Un proyecto independiente de ', name: 'Juan Morales' },
    status: 'En desarrollo abierto',
    caption: 'Imaginado a partir de San Telmo, Buenos Aires',
    sampleNote: 'Caminata de ejemplo · ilustración',
    cueDesktop: 'Da un paseo por la página',
    cueMobile: 'Cómo funciona',
  },
} satisfies Record<Locale, HeroStrings>
