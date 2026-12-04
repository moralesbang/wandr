import { defineConfig, fontProviders } from 'astro/config'

const frauncesFile = (subset) =>
  `@fontsource-variable/fraunces/files/fraunces-${subset}-opsz-normal.woff2`
const figtreeFile = (subset) =>
  `@fontsource-variable/figtree/files/figtree-${subset}-wght-normal.woff2`

const latin = [
  'U+0000-00FF',
  'U+0131',
  'U+0152-0153',
  'U+02BB-02BC',
  'U+02C6',
  'U+02DA',
  'U+02DC',
  'U+0304',
  'U+0308',
  'U+0329',
  'U+2000-206F',
  'U+20AC',
  'U+2122',
  'U+2191',
  'U+2193',
  'U+2212',
  'U+2215',
  'U+FEFF',
  'U+FFFD',
]
const latinExt = [
  'U+0100-02BA',
  'U+02BD-02C5',
  'U+02C7-02CC',
  'U+02CE-02D7',
  'U+02DD-02FF',
  'U+0304',
  'U+0308',
  'U+0329',
  'U+1D00-1DBF',
  'U+1E00-1E9F',
  'U+1EF2-1EFF',
  'U+2020',
  'U+20A0-20AB',
  'U+20AD-20C0',
  'U+2113',
  'U+2C60-2C7F',
  'U+A720-A7FF',
]

export default defineConfig({
  site: 'https://wandr.up.railway.app',
  trailingSlash: 'always',
  server: { port: 4321 },
  i18n: {
    locales: ['en', 'es'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Fraunces',
      cssVariable: '--font-fraunces',
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
      options: {
        variants: [
          {
            src: [frauncesFile('latin-ext')],
            weight: '100 900',
            style: 'normal',
            unicodeRange: latinExt,
          },
          { src: [frauncesFile('latin')], weight: '100 900', style: 'normal', unicodeRange: latin },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Figtree',
      cssVariable: '--font-figtree',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: [figtreeFile('latin-ext')],
            weight: '300 900',
            style: 'normal',
            unicodeRange: latinExt,
          },
          { src: [figtreeFile('latin')], weight: '300 900', style: 'normal', unicodeRange: latin },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Obel Mono',
      cssVariable: '--font-obel-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/ObelMono-VF.woff2'], weight: '100 900', style: 'normal' },
        ],
      },
    },
  ],
})
