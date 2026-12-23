import { setupServer } from 'msw/node'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { handlers } from '../mocks/handlers'
import { getOffices } from './client'

const server = setupServer(...handlers)

beforeAll(() => {
  // Node has no page origin; MSW needs one to resolve the relative URLs.
  vi.stubGlobal('location', new URL('http://localhost'))
  server.listen({ onUnhandledFrame: 'error' })
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

test('the API client gets the offices from the mock', async () => {
  const offices = await getOffices()

  expect(offices.map((office) => office.rooms.length)).toEqual([2, 1])
})
