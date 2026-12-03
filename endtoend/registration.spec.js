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


test ('registering an email that already exists shows an error', async function ({ page }) {
    const email = `dupe${Date.now()}_${Math.random().toString(36).slice(2, 8)}@g.ucla.edu`;
    const password = 'Password123';

    await page.goto('/');
    await page.getByRole('button', { name: 'Need an account? Register' }).click();
    await page.getByRole('textbox', { name: 'UCLA Email' }).fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);

    await page.getByRole('button', { name: 'Register' }).click();
    await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();

    await page.goto('/');
    await page.getByRole('button', { name: 'Need an account? Register' }).click();
    await page.getByRole('textbox', { name: 'UCLA Email' }).fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);

    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page.getByText('An account with this UCLA email already exists.')).toBeVisible();
});
