import type { Locale } from '../locales'

export type HowItWorksStep = { label: string; title: string; body: string }

export type HowItWorksStatus = { state: 'live' | 'building'; text: string }

export type HowItWorksStrings = {
  eyebrow: string
  title: string
  intro: string
  steps: [HowItWorksStep, HowItWorksStep, HowItWorksStep]
  figureLabel: string
  caption: string
  tools: { view: string; addFind: string; route: string }
  note: string
  finds: [string, string, string]
  doorAlt: string
  pause: string
  play: string
  replay: string
  statusHeading: string
  states: { live: string; building: string }
  statuses: HowItWorksStatus[]
  statusNote: string
}

export const howItWorksStrings = {
  en: {
    eyebrow: 'How it works',
    title: 'A walk, kept.',
    intro:
      'You walk, you notice, and later you keep it. Wandr is for after the walk, when you want to remember where that thing was.',
    steps: [
      {
        label: 'Notice',
        title: 'Something catches your eye.',
        body: 'A green door, a bookshop still lit after the rain. You don’t need to stop for long.',
      },
      {
        label: 'Keep',
        title: 'Give it a place on your map.',
        body: 'Back home, drop a find where it was and write a line about it. One find is already a whole walk.',
      },
      {
        label: 'Revisit',
        title: 'Find your way back.',
        body: 'Draw the way you went, roughly, and come back to it weeks later from your laptop or your phone.',
      },
    ],
    figureLabel: 'An illustrative walk in Wandr',
    caption: 'Sample walk · illustration, not real data',
    tools: { view: 'View', addFind: 'Add find', route: 'Route' },
    note: 'Note',
    finds: [
      'The bookshop with the green door',
      'Iron balcony full of ferns',
      'Corner café, still open',
    ],
    doorAlt: 'Sample photo: the bookshop’s green door with free books on the step',
    pause: 'Pause the walk-through',
    play: 'Play the walk-through',
    replay: 'Start the walk-through again',
    statusHeading: 'Where it is today',
    states: { live: 'Live', building: 'Being built' },
    statuses: [
      {
        state: 'live',
        text: 'Your own private journal: sign up, start a walk, give it a title and a date',
      },
      { state: 'live', text: 'Each walk opens on its own quiet map' },
      { state: 'building', text: 'Finds with a note, placed on the map' },
      { state: 'building', text: 'Drawing the route you took' },
      { state: 'building', text: 'A photo on each find' },
      { state: 'building', text: 'Share links you can take back' },
    ],
    statusNote: 'Wandr is being built in the open, a few features a week.',
  },
  es: {
    eyebrow: 'Cómo funciona',
    title: 'Una caminata, guardada.',
    intro:
      'Caminas, te fijas en algo y después lo guardas. Wandr es para después de la caminata, cuando quieres recordar dónde estaba esa cosa.',
    steps: [
      {
        label: 'Notar',
        title: 'Algo te llama la atención.',
        body: 'Una puerta verde, una librería todavía iluminada después de la lluvia. No necesitas detenerte mucho.',
      },
      {
        label: 'Guardar',
        title: 'Dale un lugar en tu mapa.',
        body: 'De vuelta en casa, deja un hallazgo donde estaba y escribe una línea sobre él. Un solo hallazgo ya es una caminata entera.',
      },
      {
        label: 'Volver',
        title: 'Encuentra el camino de regreso.',
        body: 'Dibuja el camino que hiciste, más o menos, y vuelve a él semanas después desde tu laptop o tu celular.',
      },
    ],
    figureLabel: 'Una caminata ilustrada en Wandr',
    caption: 'Caminata de ejemplo · ilustración, no son datos reales',
    tools: { view: 'Ver', addFind: 'Agregar hallazgo', route: 'Ruta' },
    note: 'Nota',
    finds: [
      'La librería de la puerta verde',
      'Balcón de hierro lleno de helechos',
      'Café de la esquina, todavía abierto',
    ],
    doorAlt: 'Foto de ejemplo: la puerta verde de la librería con libros gratis en el escalón',
    pause: 'Pausar el recorrido',
    play: 'Reproducir el recorrido',
    replay: 'Volver a iniciar el recorrido',
    statusHeading: 'Dónde estamos hoy',
    states: { live: 'Disponible', building: 'En construcción' },
    statuses: [
      {
        state: 'live',
        text: 'Tu propio diario privado: regístrate, empieza una caminata, ponle un título y una fecha',
      },
      { state: 'live', text: 'Cada caminata se abre en su propio mapa tranquilo' },
      { state: 'building', text: 'Hallazgos con una nota, ubicados en el mapa' },
      { state: 'building', text: 'Dibujar la ruta que hiciste' },
      { state: 'building', text: 'Una foto en cada hallazgo' },
      { state: 'building', text: 'Enlaces para compartir que puedes desactivar cuando quieras' },
    ],
    statusNote: 'Wandr se construye a la vista de todos, con algunas funciones nuevas por semana.',
  },
} satisfies Record<Locale, HowItWorksStrings>
