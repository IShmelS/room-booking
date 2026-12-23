import { expect, test } from 'vitest'
import { bookingTitle } from './title'

test('BR-13: the title, or the default text', () => {
  expect(bookingTitle({ title: 'Sync' })).toBe('Sync')
  expect(bookingTitle({})).toBe('Без названия')
})
