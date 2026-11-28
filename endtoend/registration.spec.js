import { test, expect } from '@playwright/test';

test ('registration is blocked for non-ucla emails', async function ({ page }) {
    await page.goto('/');

    await page.getByRole('button', { name: 'Need an account? Register' }).click();

    await page.getByRole('textbox', { name: 'UCLA Email' }).fill('joshua@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Password123');
    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page.getByText('Please use your @g.ucla.edu or @ucla.edu email.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();

});
