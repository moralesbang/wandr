import { PublicWalk, type Selection, type Walk } from '@wandr/contract'
import { pointsInStretch } from '@wandr/sharing'

export const projectWalk = (
  walk: Walk,
  selection: Selection,
  photoAddress: (photoId: string, index: number) => string,
): PublicWalk =>
  PublicWalk.parse({
    title: walk.title,
    date: walk.date,
    finds: walk.finds
      .filter((find) => selection.findIds.includes(find.id))
      .map(({ lat, lng, note, photoId }, index) => ({
        lat,
        lng,
        note,
        photo: photoId === null ? null : photoAddress(photoId, index),
      })),
    route: selection.stretch
      ? pointsInStretch(walk.route, selection.stretch).map(({ lat, lng }) => ({ lat, lng }))
      : [],
  })
