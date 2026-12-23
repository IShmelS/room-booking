import { expect, test } from '@playwright/test'

// The office is UTC+4. Here it is still the day before, so a date from the time zone of the machine fails.
test.use({ timezoneId: 'Pacific/Honolulu' })

test('a 409 keeps the form input, and another time succeeds', async ({ page }) => {
  // The seed bookings are on this day, so the next day is free.
  await page.clock.install({ time: new Date('2030-05-15T08:00:00+04:00') })
  // The key and the scenario of src/mocks/controls.ts.
  await page.addInitScript(() => sessionStorage.setItem('room-booking:controls', '{"write":"conflict"}'))
  await page.goto('/')
  // The day after today in office time. It is picked here, so that the test does not use the date field of the form.
  await page.getByRole('button', { name: 'Следующий день' }).click()
  await expect(page.getByRole('heading', { level: 2, name: /16 мая/ })).toBeVisible()

  const list = page.getByRole('region', { name: 'Расписание, Фонарь' })
  await list.getByRole('button', { name: 'Забронировать с 12:00' }).click()

  const form = page.getByRole('form', { name: 'Новая бронь' })
  const title = form.getByLabel('Название (необязательно)')
  const start = form.getByLabel('Начало')
  const end = form.getByLabel('Конец')
  const submit = form.getByRole('button', { name: 'Забронировать' })
  await title.fill('Обсуждение релиза')
  await submit.click()

  await expect(form.getByRole('alert')).toContainText('Это время уже занято')
  await expect(title).toHaveValue('Обсуждение релиза')
  await expect(start).toHaveValue('12:00')
  await expect(end).toHaveValue('13:00')
  await expect(list.getByText('Встреча с отделом продаж')).toBeVisible()
  await expect(list.getByText('12:00–12:30')).toBeVisible()

  await start.selectOption('12:30')
  await submit.click()

  await expect(form).toBeHidden()
  await expect(list.getByRole('button', { name: 'Изменить: Обсуждение релиза, 12:30–13:30' })).toBeVisible()
})
