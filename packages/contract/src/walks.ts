import { z } from 'zod'

// Why: SPEC-walks-api D1
const Title = z
  .string()
  .trim()
  .min(1, 'Give your walk a name.')
  .max(120, 'Keep the name under 120 characters.')

// Why: SPEC-walks-api D1, SPEC-walks-api D5, SPEC-walk-screen D3
const WalkDate = z.iso.date('Pick the day of the walk.')

export const NewWalk = z.object({ title: Title, date: WalkDate }).meta({ id: 'NewWalk' })
export type NewWalk = z.infer<typeof NewWalk>

export const WalkChanges = z
  .object({ title: Title.optional(), date: WalkDate.optional() })
  .meta({ id: 'WalkChanges' })
export type WalkChanges = z.infer<typeof WalkChanges>

export const Find = z
  .object({
    id: z.uuid(),
    lat: z.number(),
    lng: z.number(),
    note: z.string().nullable(),
    photoId: z.uuid().nullable(),
  })
  .meta({ id: 'Find' })
export type Find = z.infer<typeof Find>

export const RoutePoint = z
  .object({ id: z.uuid(), lat: z.number(), lng: z.number() })
  .meta({ id: 'RoutePoint' })
export type RoutePoint = z.infer<typeof RoutePoint>

export const Link = z
  .object({
    token: z.string(),
    startPointId: z.uuid().nullable(),
    endPointId: z.uuid().nullable(),
    findIds: z.array(z.uuid()),
  })
  .meta({ id: 'Link' })
export type Link = z.infer<typeof Link>

export const Walk = z
  .object({
    id: z.uuid(),
    title: z.string(),
    date: z.iso.date(),
    finds: z.array(Find),
    route: z.array(RoutePoint),
    link: Link.nullable(),
  })
  .meta({ id: 'Walk' })
export type Walk = z.infer<typeof Walk>

export const Bounds = z
  .object({ south: z.number(), west: z.number(), north: z.number(), east: z.number() })
  .meta({ id: 'Bounds' })
export type Bounds = z.infer<typeof Bounds>

export const WalkSummary = z
  .object({
    id: z.uuid(),
    title: z.string(),
    date: z.iso.date(),
    findCount: z.number().int(),
    hasLink: z.boolean(),
    bounds: Bounds.nullable(),
  })
  .meta({ id: 'WalkSummary' })
export type WalkSummary = z.infer<typeof WalkSummary>
