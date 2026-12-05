import { z } from 'zod'
import { PhotoUpload } from './photos.ts'

const Title = z
  .string()
  .trim()
  .min(1, 'Give your walk a name.')
  .max(120, 'Keep the name under 120 characters.')

const WalkDate = z.iso.date('Pick the day of the walk.')

export const NewWalk = z.object({ title: Title, date: WalkDate }).meta({ id: 'NewWalk' })
export type NewWalk = z.infer<typeof NewWalk>

export const WalkChanges = z
  .object({ title: Title.optional(), date: WalkDate.optional() })
  .meta({ id: 'WalkChanges' })
export type WalkChanges = z.infer<typeof WalkChanges>

const SpotMessage = 'Pick a spot on the map.'

const Lat = z.number(SpotMessage).min(-90, SpotMessage).max(90, SpotMessage)
const Lng = z.number(SpotMessage).min(-180, SpotMessage).max(180, SpotMessage)
export const NoteOrPhotoMessage = 'A find needs a note or a photo.'
const NoteMax = [2000, 'Keep the note under 2000 characters.'] as const
const Note = z
  .string()
  .trim()
  .max(...NoteMax)

export const NewFind = z
  .object({
    lat: Lat,
    lng: Lng,
    note: z
      .string(NoteOrPhotoMessage)
      .trim()
      .max(...NoteMax),
  })
  .refine((find) => find.note !== '', { path: ['note'], message: NoteOrPhotoMessage })
  .meta({ id: 'NewFind' })
export type NewFind = z.infer<typeof NewFind>

const CoordinateField = z
  .string(SpotMessage)
  .trim()
  .min(1, SpotMessage)
  .transform(Number)
  .meta({ type: 'string' })

export const NewPhotoFind = PhotoUpload.extend({
  lat: CoordinateField.pipe(Lat).meta({ type: 'string' }),
  lng: CoordinateField.pipe(Lng).meta({ type: 'string' }),
  note: Note.optional(),
}).meta({ id: 'NewPhotoFind' })
export type NewPhotoFind = z.infer<typeof NewPhotoFind>

export const FindChanges = z
  .object({ lat: Lat.optional(), lng: Lng.optional(), note: Note.nullable().optional() })
  .superRefine((changes, ctx) => {
    if (changes.lat !== undefined && changes.lng === undefined) {
      ctx.addIssue({ code: 'custom', path: ['lng'], message: SpotMessage })
    }
    if (changes.lng !== undefined && changes.lat === undefined) {
      ctx.addIssue({ code: 'custom', path: ['lat'], message: SpotMessage })
    }
  })
  .meta({ id: 'FindChanges' })
export type FindChanges = z.infer<typeof FindChanges>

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

export const NotOnWalkMessage = 'This point is not on this walk.'

export const NewRoute = z
  .array(z.object({ id: z.uuid().optional(), lat: Lat, lng: Lng }))
  .superRefine((points, ctx) => {
    const seen = new Set<string>()
    points.forEach(({ id }, index) => {
      if (id === undefined) return
      if (seen.has(id)) {
        ctx.addIssue({ code: 'custom', path: [index, 'id'], message: 'Each point appears once.' })
      }
      seen.add(id)
    })
  })
  .meta({ id: 'NewRoute' })
export type NewRoute = z.infer<typeof NewRoute>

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

export const CreatedPhotoFind = z
  .object({ walk: Walk, findId: Find.shape.id })
  .meta({ id: 'CreatedPhotoFind' })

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
