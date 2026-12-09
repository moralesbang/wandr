import { describe, expect, test } from 'bun:test'
import { Selection, type Walk } from '@wandr/contract'
import { projectWalk } from './project-walk.ts'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const extra = { userId: id(90), walkId: id(91), createdAt: '2026-05-01T10:00:00Z' }

const find = (n: number, note: string | null, photoId: string | null) => ({
  ...extra,
  id: id(n),
  lat: n,
  lng: -n,
  note,
  photoId,
})

const point = (n: number) => ({ ...extra, id: id(n), pointId: id(n), seq: n, lat: n, lng: -n })

const walk: Walk & Record<string, unknown> = {
  ...extra,
  id: id(1),
  title: 'Along the river',
  date: '2026-05-01',
  finds: [find(11, 'A heron', id(51)), find(12, 'Not shared', id(52)), find(13, 'Moss', null)],
  route: [point(21), point(22), point(23), point(24)],
  link: { token: 'secret', startPointId: id(21), endPointId: id(24), findIds: [id(12)] },
}

const address = (photoId: string, index: number) => `/photo/${index}/${photoId}`

describe('projectWalk', () => {
  test('returns only the allowed keys of the selected finds, in the order of the walk', () => {
    const selection = { ...extra, findIds: [id(13), id(11)], stretch: null }

    expect(projectWalk(walk, selection, address)).toStrictEqual({
      title: 'Along the river',
      date: '2026-05-01',
      finds: [
        { lat: 11, lng: -11, note: 'A heron', photo: `/photo/0/${id(51)}` },
        { lat: 13, lng: -13, note: 'Moss', photo: null },
      ],
      route: [],
    })
  })

  test('returns only the position of the route points within the stretch', () => {
    const selection = { findIds: [], stretch: { startId: id(23), endId: id(22) } }

    expect(projectWalk(walk, selection, address).route).toStrictEqual([
      { lat: 22, lng: -22 },
      { lat: 23, lng: -23 },
    ])
  })

  test('matches a selection that names an ID in uppercase', () => {
    const lettered = 'abcdef00-0000-4000-8000-000000000000'
    const selection = Selection.parse({ findIds: [lettered.toUpperCase()], stretch: null })
    const named = { ...walk, finds: [{ ...find(11, 'A heron', null), id: lettered }] }

    expect(projectWalk(named, selection, address).finds).toHaveLength(1)
  })
})
