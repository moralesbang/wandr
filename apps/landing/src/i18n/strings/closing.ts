import type { Locale } from '../locales'

export type ClosingStrings = {
  eyebrow: string
  title: string
  lede: string
  cta: string
  github: string
  caption: string
  mochiCaption: string
  mochiFound: string
  mochiFinds: string[]
  colophon: string
  colophonParagraphs: string[]
  source: string
  mochiToggle: string
  copyright: string
  license: string
}

export const closingStrings = {
  en: {
    eyebrow: 'See you out there',
    title: 'The walk goes on.',
    lede: 'Somewhere a street is drying after the rain. When you find something worth keeping, Wandr will be here.',
    cta: 'Try Wandr',
    github: 'Follow the build on GitHub',
    caption: 'Imagined after the West Village, New York',
    mochiCaption: 'Mochi is out for a walk',
    mochiFound: 'Found {label}',
    mochiFinds: [
      'a sunny step',
      'a bird on a wire',
      'a flower pot',
      'an open window',
      'a cardboard box',
      'a warm doorstep',
      'a quiet bench',
      'a butterfly',
      'tall grass',
      'a puddle',
      'another cat',
      'a fig tree',
    ],
    colophon: 'Colophon',
    colophonParagraphs: [
      'Designed and built by Juan Morales, with an AI coding agent, from the Wandr design system.',
      'Set in Fraunces, Figtree and Obel Mono. Built with Astro and served by Caddy on Railway.',
      'The film and photographs were generated with Higgsfield, imagined after San Telmo in Buenos Aires and the West Village in New York. They are illustrations, not places I photographed.',
      'No analytics, no cookies, no trackers.',
    ],
    source: 'Source of this page',
    mochiToggle: 'Take Mochi for a walk',
    copyright: '© 2026 Juan Morales',
    license: 'Open source under the MIT License',
  },
  es: {
    eyebrow: 'Nos vemos por ahí',
    title: 'La caminata continúa.',
    lede: 'En algún lugar una calle se está secando después de la lluvia. Cuando encuentres algo que valga la pena guardar, Wandr estará aquí.',
    cta: 'Prueba Wandr',
    github: 'Sigue la construcción en GitHub',
    caption: 'Imaginado a partir del West Village, Nueva York',
    mochiCaption: 'Mochi salió de paseo',
    mochiFound: 'Encontró {label}',
    mochiFinds: [
      'un escalón soleado',
      'un pájaro en un cable',
      'una maceta',
      'una ventana abierta',
      'una caja de cartón',
      'un umbral cálido',
      'un banco tranquilo',
      'una mariposa',
      'pasto alto',
      'un charco',
      'otro gato',
      'una higuera',
    ],
    colophon: 'Colofón',
    colophonParagraphs: [
      'Diseñado y construido por Juan Morales, con un agente de programación de IA, a partir del sistema de diseño de Wandr.',
      'Tipografías: Fraunces, Figtree y Obel Mono. Construido con Astro y servido por Caddy en Railway.',
      'El video y las fotografías se generaron con Higgsfield, imaginados a partir de San Telmo en Buenos Aires y el West Village en Nueva York. Son ilustraciones, no lugares que yo haya fotografiado.',
      'Sin analítica, sin cookies, sin rastreadores.',
    ],
    source: 'Código fuente de esta página',
    mochiToggle: 'Saca a pasear a Mochi',
    copyright: '© 2026 Juan Morales',
    license: 'Código abierto bajo la licencia MIT',
  },
} satisfies Record<Locale, ClosingStrings>
