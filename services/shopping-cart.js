import { BASE_URL } from '../config/env.js';

export async function getProductQuantity(page, productName) {
  await page.goto(`${BASE_URL}/cart`);
  await page.getByRole('heading', { name: /Shopping cart/i }).waitFor({
    state: 'visible',
  });
  const loggedIn = await page
    .getByRole('link', { name: 'Log out', exact: true })
    .isVisible();
  if (!loggedIn) {
    throw new Error('Cart session is not authenticated');
  }

  return page.evaluate((name) => {
    let total = 0;
    for (const row of document.querySelectorAll('tr')) {
      const product = row.querySelector('td.product a.product-name');
      if (!product || product.textContent.trim() !== name) {
        continue;
      }

      const quantity = row.querySelector('td.quantity input.qty-input');
      if (!quantity || !/^\d+$/.test(quantity.value)) {
        throw new Error('Invalid cart quantity');
      }
      total += Number(quantity.value);
    }
    return total;
  }, productName);
}

export async function addToCart(page) {
  const cartQty = page.locator('.header-links .cart-qty').first();
  const text = await cartQty.textContent();
  const match = text && text.match(/^\s*\(\s*(\d+)\s*\)\s*$/);
  if (!match) {
    throw new Error('Invalid cart count');
  }

  const before = Number(match[1]);
  await page.locator('.add-to-cart-panel .add-to-cart-button').click();
  await page.waitForFunction(
    (previousCount) => {
      const counter = document.querySelector('.header-links .cart-qty');
      const current = counter && counter.textContent.match(/^\s*\(\s*(\d+)\s*\)\s*$/);
      return current && Number(current[1]) > previousCount;
    },
    { timeout: 30000 },
    before
  );
}
