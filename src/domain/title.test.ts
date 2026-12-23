import { expect, test } from 'vitest'
import { bookingTitle } from './title'

test('BR-13: the title, or the default text with the start time', () => {
  expect(bookingTitle({ title: 'Sync', start: '10:00' })).toBe('Sync')
  expect(bookingTitle({ start: '10:30' })).toBe('Сотрудник #1 10:30')
})
