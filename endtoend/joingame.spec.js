import { test, expect } from '@playwright/test';

function randomTag(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function futureDate() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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

test('user can create a game, log out, log in from a different account, and join it', async ({ page }) => {
  const hostEmail = `e2ehost_${randomTag()}@g.ucla.edu`;
  const joinerEmail = `e2ejoiner_${randomTag()}@ucla.edu`;
  const password = 'Password123';
  const gameTitle = `E2E Join Run ${randomTag(6)}`;

  // 1. Account A registers, logs in, and hosts a match
  await registerAndLogIn(page, hostEmail, password);
  await page.getByRole('button', { name: '+ Host a Match', exact: true }).click();
  await page.getByRole('textbox', { name: 'e.g. Wooden Evening 5s /' }).fill(gameTitle);
  await page.getByRole('combobox').nth(0).selectOption('wooden-2');
  await page.locator('input[type="date"]').fill(futureDate());
  await page.locator('input[type="time"]').nth(0).fill('19:00');
  await page.locator('input[type="time"]').nth(1).fill('20:30');
  await page.getByRole('combobox').nth(2).selectOption('Intermediate');
  await page.getByRole('button', { name: 'Create Match' }).click();
  await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  // 2. Log out of Account A
  await page.locator('.user-profile-btn').click();
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();

  // 3. Register and log in as Account B in the same browser
  await registerAndLogIn(page, joinerEmail, password);

  // 4. Account B sees Account A's match and joins it
  const matchCard = page.locator('.match-card', { hasText: gameTitle });
  await expect(matchCard).toBeVisible();
  await expect(matchCard.getByText('1 / 10 Spots Confirmed')).toBeVisible();

  await matchCard.getByRole('button', { name: 'Join' }).click();
  await expect(matchCard.getByText('2 / 10 Spots Confirmed')).toBeVisible();
  await expect(matchCard.getByText('✓ You are confirmed on the roster')).toBeVisible();

  // 5. Verify persistence across page reload and roster visibility
  await page.reload();
  const reloadedCard = page.locator('.match-card', { hasText: gameTitle });
  await expect(reloadedCard.getByText('2 / 10 Spots Confirmed')).toBeVisible();
  await expect(reloadedCard.getByText('✓ You are confirmed on the roster')).toBeVisible();

  await reloadedCard.getByRole('button', { name: 'View Roster' }).click();
  await expect(page.locator('.modal-content')).toContainText('(You)');
});
