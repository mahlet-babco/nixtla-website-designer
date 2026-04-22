import { test, expect } from '@playwright/test'

test('Nixtla homepage loads correctly', async ({ page }) => {
  const response = await page.goto('/')
  expect(response?.status()).toBeLessThan(400)
  await expect(page).toHaveTitle(/Nixtla/i)
  await page.screenshot({ path: 'homepage.jpg' })
})
