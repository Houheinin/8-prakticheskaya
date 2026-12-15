import { expect, test } from '@playwright/test';

async function openTimeStep(page, request) {
  const response = await request.get('/api/meta');
  const { fixtureDates, today } = await response.json();
  await page.goto('/booking/2/1');
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await expect(page).toHaveURL(/\/booking\/2\/2$/);
  return { weekday: fixtureDates.weekday, today };
}

test('T05: параметры и услуги восстанавливаются после обновления', async ({ page, request }) => {
  const { weekday } = await openTimeStep(page, request);
  await page.getByLabel('Дата', { exact: true }).fill(weekday);
  await page.getByLabel('Начало (час)').fill('10');
  await page.getByLabel('Продолжительность (ч)').fill('2');
  await page.getByLabel('Количество участников').fill('3');
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await page.getByRole('checkbox', { name: /Проектор/ }).check();

  await page.reload();

  await expect(page).toHaveURL(/\/booking\/2\/3$/);
  await expect(page.getByRole('checkbox', { name: /Проектор/ })).toBeChecked();
  await expect(page.getByText('Итого: 2 900 ₽', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.getByLabel('Дата', { exact: true })).toHaveValue(weekday);
  await expect(page.getByLabel('Начало (час)')).toHaveValue('10');
  await expect(page.getByLabel('Продолжительность (ч)')).toHaveValue('2');
  await expect(page.getByLabel('Количество участников')).toHaveValue('3');
});

test('T07: выход за часы работы и прошедшая дата блокируют переход', async ({ page, request }) => {
  const { weekday, today } = await openTimeStep(page, request);
  const yesterday = new Date(today + 'T12:00:00Z');
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const date = page.getByLabel('Дата', { exact: true });
  const next = page.getByRole('button', { name: 'Продолжить' });
  await date.fill(weekday);
  await page.getByLabel('Начало (час)').fill('19');
  await page.getByLabel('Продолжительность (ч)').fill('2');
  await next.click();
  await expect(page).toHaveURL(/\/booking\/2\/2$/);
  await expect(page.getByLabel('Продолжительность (ч)')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Начало (час)').fill('9');
  await date.fill(yesterday.toISOString().slice(0, 10));
  await next.click();
  await expect(page).toHaveURL(/\/booking\/2\/2$/);
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await expect(date).toBeFocused();
});
