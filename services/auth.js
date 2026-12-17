import { BASE_URL } from '../config/env.js';

export async function login(page, account) {
  await page.goto(`${BASE_URL}/login`);
  await page
    .getByRole('textbox', { name: 'Email:', exact: true })
    .fill(account.email);
  await page.getByLabel('Password:', { exact: true }).fill(account.password);

  await Promise.all([
    page.waitForNavigation(),
    page.getByRole('button', { name: 'Log in', exact: true }).click(),
  ]);
}
