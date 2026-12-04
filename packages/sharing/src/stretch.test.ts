import { describe, expect, test } from 'bun:test'
import * as fc from 'fast-check'
import { pointsInStretch, type RoutePoint } from './stretch.ts'

const point = fc.record({
  id: fc.string({ minLength: 1 }),
  lat: fc.double({ min: -90, max: 90, noNaN: true }),
  lng: fc.double({ min: -180, max: 180, noNaN: true }),
})

const anyRoute = fc.uniqueArray(point, { selector: (p) => p.id, minLength: 2, maxLength: 40 })

const routeWithEnds = anyRoute.chain((points) =>
  fc.record({
    route: fc.constant(points),
    startId: fc.constantFrom(...points.map((p) => p.id)),
    endId: fc.constantFrom(...points.map((p) => p.id)),
  }),
)

const ids = (points: readonly RoutePoint[]) => points.map((p) => p.id)

const isRunOf = (run: readonly RoutePoint[], points: readonly RoutePoint[]) => {
  const first = points.indexOf(run[0]!)
  return run.every((p, offset) => points[first + offset] === p)
}

describe('pointsInStretch, for any route', () => {
  test('swapping the ends shows the same points', () => {
    fc.assert(
      fc.property(routeWithEnds, ({ route, startId, endId }) => {
        expect(pointsInStretch(route, { startId: endId, endId: startId })).toEqual(
          pointsInStretch(route, { startId, endId }),
        )
      }),
    )
  })

  test('two distinct ends on the route show an unbroken run of it, in route order, that starts and ends at them', () => {
    fc.assert(
      fc.property(
        routeWithEnds.filter(({ startId, endId }) => startId !== endId),
        ({ route, startId, endId }) => {
          const shown = pointsInStretch(route, { startId, endId })
          expect(isRunOf(shown, route)).toBe(true)
          expect([shown[0]!.id, shown.at(-1)!.id].toSorted()).toEqual([startId, endId].toSorted())
        },
      ),
    )
  })

  test('the same point at both ends shows no route', () => {
    fc.assert(
      fc.property(routeWithEnds, ({ route, startId }) => {
        expect(pointsInStretch(route, { startId, endId: startId })).toEqual([])
      }),
    )
  })

  test('an end not on the route shows no route', () => {
    fc.assert(
      fc.property(routeWithEnds, fc.string(), ({ route, startId }, missing) => {
        fc.pre(!ids(route).includes(missing))
        expect(pointsInStretch(route, { startId, endId: missing })).toEqual([])
        expect(pointsInStretch(route, { startId: missing, endId: startId })).toEqual([])
      }),
    )
  })
})
