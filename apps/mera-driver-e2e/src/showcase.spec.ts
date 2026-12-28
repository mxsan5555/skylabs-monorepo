import { test, expect } from '@playwright/test';

test('the root redirects to the component showcase', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/showcase$/);
  await expect(page).toHaveTitle(/Component showcase/);
});

test('the showcase renders its Material 3 components', async ({ page }) => {
  await page.goto('/showcase');
  await expect(page.locator('md-showcase')).toBeVisible();
  await expect(page.locator('md-filled-button').first()).toBeVisible();
});

test('an unknown URL falls back to the showcase', async ({ page }) => {
  await page.goto('/does-not-exist');
  await expect(page).toHaveURL(/\/showcase$/);
});
