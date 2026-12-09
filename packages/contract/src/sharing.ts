import { z } from 'zod'

const SelectedId = z.uuid().toLowerCase()

export const Selection = z
  .object({
    findIds: z.array(SelectedId),
    stretch: z.object({ startId: SelectedId, endId: SelectedId }).nullable(),
  })
  .refine(({ findIds, stretch }) => findIds.length > 0 || stretch !== null, {
    message: 'Select at least one find or a stretch.',
  })
  .refine(({ stretch }) => stretch === null || stretch.startId !== stretch.endId, {
    path: ['stretch', 'endId'],
    message: 'Pick two different points for the stretch.',
  })
  .meta({ id: 'Selection' })
export type Selection = z.infer<typeof Selection>

export const PublicWalk = z
  .object({
    title: z.string(),
    date: z.iso.date(),
    finds: z.array(
      z.object({
        lat: z.number(),
        lng: z.number(),
        note: z.string().nullable(),
        photo: z.string().nullable(),
      }),
    ),
    route: z.array(z.object({ lat: z.number(), lng: z.number() })),
  })
  .meta({ id: 'PublicWalk' })
export type PublicWalk = z.infer<typeof PublicWalk>
