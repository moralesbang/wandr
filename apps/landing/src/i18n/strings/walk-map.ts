import type { Locale } from '../locales'

export type WalkMapStrings = {
  title: string
  date: string
  streets: { defensa: string; carlosCalvo: string; humberto: string }
  findsOne: string
  findsOther: string
}

export const walkMapStrings = {
  en: {
    title: 'Old houses of San Telmo',
    date: 'Sat 21 Nov 2026',
    streets: { defensa: 'Defensa', carlosCalvo: 'Carlos Calvo', humberto: 'Humberto 1º' },
    findsOne: '{count} find',
    findsOther: '{count} finds',
  },
  es: {
    title: 'Casas antiguas de San Telmo',
    date: 'sáb 21 nov 2026',
    streets: { defensa: 'Defensa', carlosCalvo: 'Carlos Calvo', humberto: 'Humberto 1º' },
    findsOne: '{count} hallazgo',
    findsOther: '{count} hallazgos',
  },
} satisfies Record<Locale, WalkMapStrings>

export const findsLabel = (locale: Locale, count: number): string => {
  const strings = walkMapStrings[locale]
  const template = count === 1 ? strings.findsOne : strings.findsOther
  return template.replace('{count}', String(count))
}
