import { test, expect } from '@playwright/test';

function randomTag(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

async function registerAndLogIn(page, email, password) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Need an account? Register' }).click();
  await page.getByRole('textbox', { name: 'UCLA Email' }).fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('Account created! You can now log in.')).toBeVisible();

  await page.getByRole('button', { name: 'Already have an account? Log' }).click();
  await page.getByRole('textbox', { name: 'UCLA Email' }).fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page.getByRole('button', { name: '+ Host a Match', exact: true })).toBeVisible();
}

// 1x1 transparent PNG bytes
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

test('users can filter players by position and view full Athlete Profile card', async ({ page }) => {
  const playerAEmail = `e2eprof_a_${randomTag()}@g.ucla.edu`;
  const playerBEmail = `e2eprof_b_${randomTag()}@ucla.edu`;
  const password = 'Password123';
  const displayName = `Point Guard ${randomTag(5)}`;

  // 1. Player A sets up their Athlete Profile with PG position and photo
  await registerAndLogIn(page, playerAEmail, password);
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('textbox', { name: 'Enter your display name' }).fill(displayName);
  await page.locator('.modal-content select').selectOption('Point Guard (PG)');
  await page.locator('.modal-content input[type="file"]').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: TINY_PNG,
  });
  await expect(page.getByText('Photo ready')).toBeVisible();
  await page.getByRole('button', { name: 'Save Profile' }).click();
  await expect(page.getByRole('heading', { name: `Welcome back, ${displayName}!` })).toBeVisible();

  // Log out of Player A
  await page.locator('.user-profile-btn').click();
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();

  // 2. Player B logs in, searches by position (PG), and clicks Player A's profile card
  await registerAndLogIn(page, playerBEmail, password);
  await page.getByRole('button', { name: 'Friends', exact: true }).click();
  await page.getByRole('button', { name: 'Find UCLA Players' }).click();

  // Filter out Player A with C pill, then bring back with PG pill
  await page.locator('.position-filter-pills').getByRole('button', { name: 'C', exact: true }).click();
  await expect(page.locator('.friend-card-row', { hasText: displayName })).toHaveCount(0);

  await page.locator('.position-filter-pills').getByRole('button', { name: 'PG', exact: true }).click();
  const rowA = page.locator('.friend-card-row', { hasText: displayName });
  await expect(rowA).toBeVisible();
  await expect(rowA).toContainText('Point Guard (PG)');
  await expect(rowA.locator('img.player-avatar-img')).toBeVisible();

  // Click Player A to view full Athlete Profile card
  await rowA.locator('.clickable-player-info').click();
  const cardModal = page.locator('.player-profile-modal');
  await expect(cardModal).toBeVisible();
  await expect(cardModal.locator('.player-profile-name')).toHaveText(displayName);
  await expect(cardModal).toContainText(playerAEmail.toLowerCase());
  await expect(cardModal).toContainText('Point Guard (PG)');
  await expect(cardModal.locator('img.player-avatar-img')).toBeVisible();

  // Add friend directly from the Athlete Profile card
  await cardModal.getByRole('button', { name: '+ Add Friend' }).click();
  await expect(cardModal.getByText('✓ Friend')).toBeVisible();
});
