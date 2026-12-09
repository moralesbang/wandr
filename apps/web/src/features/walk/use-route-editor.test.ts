import type { RoutePoint } from '@wandr/sharing'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { useRouteEditor } from './use-route-editor'

const seed = [
  { id: 'a', lng: 0, lat: 0 },
  { id: 'b', lng: 2, lat: 2 },
]

const setup = (initial: RoutePoint[] = seed) => {
  const ids = ['n1', 'n2', 'n3']
  const onCommit = vi.fn<(route: RoutePoint[]) => void>()
  const hook = renderHook(() =>
    useRouteEditor({ route: initial, newId: () => ids.shift() ?? 'extra', onCommit }),
  )
  return { ...hook, onCommit }
}

describe('useRouteEditor', () => {
  test('append adds a point with the generated id and commits the whole route', () => {
    const { result, onCommit } = setup()
    act(() => result.current.append({ lng: 5, lat: 6 }))
    const expected = [...seed, { id: 'n1', lng: 5, lat: 6 }]
    expect(result.current.route).toEqual(expected)
    expect(onCommit).toHaveBeenCalledWith(expected)
  })

  test('insert adds a point after the given one with a generated id', () => {
    const { result, onCommit } = setup()
    act(() => result.current.insertAfter('a', { lng: 1, lat: 1 }))
    const expected = [seed[0], { id: 'n1', lng: 1, lat: 1 }, seed[1]]
    expect(result.current.route).toEqual(expected)
    expect(onCommit).toHaveBeenCalledWith(expected)
  })

  test('move keeps the id and changes the position', () => {
    const { result, onCommit } = setup()
    act(() => result.current.move('b', { lng: 9, lat: 8 }))
    const expected = [seed[0], { id: 'b', lng: 9, lat: 8 }]
    expect(result.current.route).toEqual(expected)
    expect(onCommit).toHaveBeenCalledWith(expected)
  })

  test('toggling a point selects it and toggling again unselects it, without committing', () => {
    const { result, onCommit } = setup()
    act(() => result.current.toggleSelect('a'))
    expect(result.current.selectedPointId).toBe('a')
    act(() => result.current.toggleSelect('b'))
    expect(result.current.selectedPointId).toBe('b')
    act(() => result.current.toggleSelect('b'))
    expect(result.current.selectedPointId).toBeNull()
    expect(onCommit).not.toHaveBeenCalled()
  })

  test('append clears the selection', () => {
    const { result } = setup()
    act(() => result.current.toggleSelect('a'))
    act(() => result.current.append({ lng: 5, lat: 6 }))
    expect(result.current.selectedPointId).toBeNull()
  })

  test('delete removes the point, clears the selection and commits', () => {
    const { result, onCommit } = setup()
    act(() => result.current.toggleSelect('a'))
    act(() => result.current.remove('a'))
    expect(result.current.route).toEqual([seed[1]])
    expect(result.current.selectedPointId).toBeNull()
    expect(onCommit).toHaveBeenCalledWith([seed[1]])
  })

  test('deleting the only point commits an empty route', () => {
    const { result, onCommit } = setup([{ id: 'a', lng: 0, lat: 0 }])
    act(() => result.current.remove('a'))
    expect(result.current.route).toEqual([])
    expect(onCommit).toHaveBeenCalledWith([])
  })

  test('clear empties the route, clears the selection and commits', () => {
    const { result, onCommit } = setup()
    act(() => result.current.toggleSelect('a'))
    act(() => result.current.clear())
    expect(result.current.route).toEqual([])
    expect(result.current.selectedPointId).toBeNull()
    expect(onCommit).toHaveBeenCalledWith([])
  })

  test('clearSelection unselects', () => {
    const { result } = setup()
    act(() => result.current.toggleSelect('a'))
    act(() => result.current.clearSelection())
    expect(result.current.selectedPointId).toBeNull()
  })

  test('the route is seeded once: a new seed prop does not replace local edits', () => {
    const onCommit = vi.fn<(route: RoutePoint[]) => void>()
    const { result, rerender } = renderHook(
      ({ route }) => useRouteEditor({ route, newId: () => 'n', onCommit }),
      { initialProps: { route: seed } },
    )
    act(() => result.current.move('a', { lng: 7, lat: 7 }))
    rerender({ route: seed })
    expect(result.current.route[0]).toEqual({ id: 'a', lng: 7, lat: 7 })
  })
})
