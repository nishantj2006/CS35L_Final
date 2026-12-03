
import {test, expect} from '@playwright/test';

function generateRandomString(length) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const charactersLength = characters.length;
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charactersLength);
    result = result + characters.charAt(randomIndex);
  }

  return result;
}
function uniqueEmail(){
    return 'e2e' + generateRandomString(10) + '@g.ucla.edu';
}

function futureDate(){
    const date = new Date();
    date.setDate(date.getDate() + 1);

    const year = date.getFullYear();
    let month = date.getMonth() + 1;
    let day = date.getDate();

    if (month < 10){
        month = '0' + month;
    }
    if (day < 10){
        day = '0' + day;
    }
    return `${year}-${month}-${day}`;
}

async function registerAndLogIn(page, email, password) {
    await page.goto('/');

    await page.getByRole('button', { name: 'Need an account? Register' }).click();

    await page.getByRole('textbox', { name: 'UCLA Email' }).fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
    const response = await page.request.get('http://localhost:5001/dev/latest-code?email=' + email);
    const data = await response.json();

    await page.getByRole('textbox', { name: 'Verification Code' }).fill(data.code);
    await page.getByRole('button', { name: 'Verify' }).click();

    await expect(page.getByRole('button', { name: '+ Host a Match', exact: true })).toBeVisible();
}

test('a new user can create a game and see it in the feed', async function ({ page }) {
    const email = uniqueEmail();
    const password = 'Password123';
    const gameTitle = 'E2E Game ' + generateRandomString(6);

    await registerAndLogIn(page, email, password);

    await page.getByRole('button', { name: '+ Host a Match', exact: true }).click();

    await page.getByRole('textbox', { name: 'e.g. Wooden Evening 5s /' }).fill(gameTitle); 
    await page.getByRole('combobox').first().selectOption('wooden-1');
    await page.locator('input[type="date"]').fill(futureDate());
    await page.locator('input[type="time"]').nth(0).fill('19:00');
    await page.locator('input[type="time"]').nth(1).fill('20:00');
    await page.getByRole('combobox').nth(2).selectOption('Competitive / Club');
    await page.getByRole('button', { name: 'Create Match' }).click();
    await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
    await page.getByRole('button', { name: '✕' }).click();
    await expect(page.getByRole('main').getByRole('heading', { name: gameTitle })).toBeVisible();

});



