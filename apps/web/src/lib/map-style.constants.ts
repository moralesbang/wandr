import type { ExpressionSpecification } from 'maplibre-gl'

// Why: architecture §10
export const mapTokenNames = [
  'map-land',
  'map-water',
  'map-park',
  'map-building',
  'map-road',
  'map-road-casing',
  'map-label',
  'route',
  'route-casing',
  'link-band',
  'background',
] as const

export const TILES = 'https://tiles.openfreemap.org/planet'
export const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'
export const FONT = ['Noto Sans Regular']
export const NAME: ExpressionSpecification = ['coalesce', ['get', 'name_en'], ['get', 'name']]

export const MINOR_ROADS = ['minor', 'service', 'track']
export const MAJOR_ROADS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
