import { getAbsoluteLocaleUrl, getRelativeLocaleUrl } from 'astro:i18n'

export const locales = ['en', 'es'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

export const htmlLang = { en: 'en', es: 'es-419' } as const satisfies Record<Locale, string>

export const ogLocale = { en: 'en_US', es: 'es_419' } as const satisfies Record<Locale, string>

export const localeUrl = (locale: Locale, path = ''): string => getRelativeLocaleUrl(locale, path)

export const localeAbsoluteUrl = (locale: Locale, path = ''): string =>
  getAbsoluteLocaleUrl(locale, path)

export const otherLocale = (locale: Locale): Locale => (locale === 'en' ? 'es' : 'en')
