import type { Locale } from '../locales'

export type MakerStrings = {
  eyebrow: string
  title: string
  paragraphs: [string, string, string, string]
  closing: string
  signature: string
  role: string
  findMe: string
  linkLabel: string
  portraitAlt: string
}

export const makerLink = 'https://github.com/moralesbang'

export const makerStrings = {
  en: {
    eyebrow: 'Behind Wandr',
    title: 'A note from the maker.',
    paragraphs: [
      'I used to live in a neighbourhood full of beautiful old houses, and walking through it was one of my favourite things to do. Those walks stayed with me, but I had no way to keep them. More than once I wanted to repeat one exactly as I’d done it and realised I had never saved the way.',
      'Wandr is what I’m building for that: a quiet place to put what caught my eye, on a map, so I can find it again and, one day, show it to someone who’d enjoy it too.',
      'It’s also how I practise the job I care about. I do the product, the design and the engineering, and I build with an AI coding agent. I write the brief, the scope and the architecture, decide what matters, and let the agent work inside rules that fail the build when they’re broken. A designer friend reviewed the colours and the dark mode with me.',
      'It’s small on purpose, and it isn’t finished. If you try it, I’d love to hear what you kept.',
    ],
    closing: 'See you out there,',
    signature: 'Juan',
    role: 'Juan Morales · Creator and maintainer of Wandr',
    findMe: 'Find me',
    linkLabel: 'GitHub · @moralesbang',
    portraitAlt: 'Juan Morales',
  },
  es: {
    eyebrow: 'Detrás de Wandr',
    title: 'Una nota del creador.',
    paragraphs: [
      'Antes vivía en un barrio lleno de casas antiguas hermosas, y caminarlo era una de mis cosas favoritas. Esas caminatas se quedaron conmigo, pero no tenía forma de guardarlas. Más de una vez quise repetir una tal como la había hecho y me di cuenta de que nunca había guardado el camino.',
      'Wandr es lo que estoy construyendo para eso: un lugar tranquilo donde poner lo que me llamó la atención, en un mapa, para poder encontrarlo otra vez y, algún día, mostrárselo a alguien a quien también le guste.',
      'También es mi forma de practicar el oficio que me importa. Hago el producto, el diseño y la ingeniería, y construyo con un agente de programación con IA. Escribo el brief, el alcance y la arquitectura, decido qué importa y dejo que el agente trabaje dentro de reglas que hacen fallar la compilación cuando se rompen. Un amigo diseñador revisó conmigo los colores y el modo oscuro.',
      'Es pequeño a propósito y no está terminado. Si lo pruebas, me encantaría saber qué guardaste.',
    ],
    closing: 'Nos vemos por ahí,',
    signature: 'Juan',
    role: 'Juan Morales · Creador y responsable de Wandr',
    findMe: 'Encuéntrame en',
    linkLabel: 'GitHub · @moralesbang',
    portraitAlt: 'Juan Morales',
  },
} satisfies Record<Locale, MakerStrings>
