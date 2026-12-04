import type { Locale } from '../locales'

export type WanderingStrings = {
  eyebrow: string
  title: string
  paragraphs: [string, string, string]
  promise: string
  caption: string
  imageAlt: string
  markerLabel: string
  sample: { label: string; title: string; body: string }
}

export const wanderingStrings = {
  en: {
    eyebrow: 'Made for wandering',
    title: 'Not every walk needs a destination.',
    paragraphs: [
      'Wandr doesn’t count your steps, your pace or your streaks. There are no leaderboards, likes or followers. A walk doesn’t have to be an achievement to be worth keeping.',
      'It doesn’t follow you around either. Wandr keeps the walk you choose to remember, after the fact. It never records where you go, and your location is never stored.',
      'Your walks are private by default. When share links arrive, you’ll pick the finds and the one stretch a friend sees, through a link that opens without an account and that you can take back.',
    ],
    promise: 'No streaks · No tracking · Private by default',
    caption: 'Further along the same street',
    imageAlt: 'A quiet street of old houses after the rain, plane trees and a lit window',
    markerLabel: 'Open a find on this street',
    sample: {
      label: 'Sample find',
      title: 'Free books on the step',
      body: 'Someone left a crate of paperbacks outside the door. Took one. Left one.',
    },
  },
  es: {
    eyebrow: 'Hecho para vagar',
    title: 'No toda caminata necesita un destino.',
    paragraphs: [
      'Wandr no cuenta tus pasos, tu ritmo ni tus rachas. No hay rankings, “me gusta” ni seguidores. Una caminata no tiene que ser un logro para que valga la pena guardarla.',
      'Tampoco te sigue. Wandr guarda la caminata que eliges recordar, después de hacerla. Nunca registra por dónde andas, y tu ubicación nunca se guarda.',
      'Tus caminatas son privadas por defecto. Cuando lleguen los enlaces para compartir, elegirás los hallazgos y el único tramo que verá un amigo, con un enlace que se abre sin cuenta y que puedes desactivar cuando quieras.',
    ],
    promise: 'Sin rachas · Sin rastreo · Privado por defecto',
    caption: 'Más adelante, en la misma calle',
    imageAlt:
      'Una calle tranquila de casas antiguas después de la lluvia, árboles en la vereda y una ventana encendida',
    markerLabel: 'Abre un hallazgo en esta calle',
    sample: {
      label: 'Hallazgo de ejemplo',
      title: 'Libros gratis en el escalón',
      body: 'Alguien dejó una caja de libros de bolsillo junto a la puerta. Me llevé uno. Dejé otro.',
    },
  },
} satisfies Record<Locale, WanderingStrings>
