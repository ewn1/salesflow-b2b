import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from './useMediaQuery'

const QUERY = '(max-width: 40rem)'

// A fake matchMedia whose answer the test can change, like resizing a window.
function stubMatchMedia(initial: boolean) {
  let matches = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    get matches() {
      return matches
    },
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  }))
  return {
    listeners,
    resize(next: boolean) {
      matches = next
      listeners.forEach((listener) => listener())
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useMediaQuery', () => {
  it('is false where the browser cannot answer media queries', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result } = renderHook(() => useMediaQuery(QUERY))

    expect(result.current).toBe(false)
  })

  it('tells whether the query matches right now', () => {
    stubMatchMedia(true)
    const { result } = renderHook(() => useMediaQuery(QUERY))

    expect(result.current).toBe(true)
  })

  it('follows the screen when it changes', () => {
    const screen = stubMatchMedia(false)
    const { result } = renderHook(() => useMediaQuery(QUERY))

    act(() => screen.resize(true))

    expect(result.current).toBe(true)
  })

  it('stops listening once the component is gone', () => {
    const screen = stubMatchMedia(false)
    const { unmount } = renderHook(() => useMediaQuery(QUERY))

    unmount()

    expect(screen.listeners.size).toBe(0)
  })
})
