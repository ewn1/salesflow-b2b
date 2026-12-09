import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchDashboard } from './api'
import type { Dashboard, Period } from './api'
import { useDashboard } from './useDashboard'

vi.mock('./api', () => ({ fetchDashboard: vi.fn() }))

const fetchMock = vi.mocked(fetchDashboard)

function dashboardWith(revenue: number): Dashboard {
  return {
    summary: {
      revenue,
      ordersCount: 1,
      averageTicket: revenue,
      activeClients: 1,
    },
    months: [],
    categories: [],
    states: [],
    segments: [],
    clients: [],
  }
}

// A promise the test settles by hand, to control when each answer arrives.
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function render(period: Period = {}) {
  return renderHook(({ period }) => useDashboard(period), {
    initialProps: { period },
  })
}

describe('useDashboard', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('starts loading and then exposes the data', async () => {
    const answer = deferred<Dashboard>()
    fetchMock.mockReturnValueOnce(answer.promise)

    const { result } = render()

    expect(result.current).toMatchObject({
      data: null,
      loading: true,
      error: false,
    })

    await act(async () => answer.resolve(dashboardWith(100)))

    expect(result.current).toMatchObject({
      data: dashboardWith(100),
      loading: false,
      error: false,
    })
  })

  it('asks the API for the given period', async () => {
    fetchMock.mockResolvedValue(dashboardWith(1))

    const { result } = render({ from: '2026-01-01', to: '2026-03-31' })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(fetchMock).toHaveBeenCalledWith({
      from: '2026-01-01',
      to: '2026-03-31',
    })
  })

  it('reports an error when the first load fails', async () => {
    fetchMock.mockRejectedValueOnce(new Error('boom'))

    const { result } = render()

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current).toMatchObject({ data: null, error: true })
  })

  it('keeps the previous data while a new period loads', async () => {
    const second = deferred<Dashboard>()
    fetchMock
      .mockResolvedValueOnce(dashboardWith(100))
      .mockReturnValueOnce(second.promise)

    const { result, rerender } = render()
    await waitFor(() => expect(result.current.data).toEqual(dashboardWith(100)))

    rerender({ period: { from: '2026-02-01' } })

    await waitFor(() => expect(result.current.loading).toBe(true))
    expect(result.current.data).toEqual(dashboardWith(100))

    await act(async () => second.resolve(dashboardWith(200)))

    expect(result.current.data).toEqual(dashboardWith(200))
    expect(result.current.loading).toBe(false)
  })

  it('ignores an old answer that arrives after a newer one', async () => {
    const slow = deferred<Dashboard>()
    const fast = deferred<Dashboard>()
    fetchMock
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise)

    const { result, rerender } = render({ from: '2026-01-01' })
    rerender({ period: { from: '2026-02-01' } })

    await act(async () => fast.resolve(dashboardWith(200)))
    await act(async () => slow.resolve(dashboardWith(100)))

    expect(result.current.data).toEqual(dashboardWith(200))
  })

  it('tries again on reload and clears the error', async () => {
    const retry = deferred<Dashboard>()
    fetchMock
      .mockRejectedValueOnce(new Error('boom'))
      .mockReturnValueOnce(retry.promise)

    const { result } = render()
    await waitFor(() => expect(result.current.error).toBe(true))

    act(() => result.current.reload())

    await waitFor(() =>
      expect(result.current).toMatchObject({ loading: true, error: false }),
    )

    await act(async () => retry.resolve(dashboardWith(300)))

    expect(result.current).toMatchObject({
      data: dashboardWith(300),
      loading: false,
      error: false,
    })
  })

  it('does not load again for an equal period in a new object', async () => {
    fetchMock.mockResolvedValue(dashboardWith(1))

    const { result, rerender } = render({ from: '2026-01-01' })
    await waitFor(() => expect(result.current.loading).toBe(false))

    rerender({ period: { from: '2026-01-01' } })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
