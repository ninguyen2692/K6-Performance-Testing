
export async function addToCart(page) {
  // Get cart quantity before adding
  const cartQty = page.locator('.header-links .cart-qty').first();

  await cartQty.waitFor({
    state: 'visible',
    timeout: 10000,
  });

  const beforeText = await cartQty.textContent();
  const beforeMatch = beforeText?.match(/^\s*\(\s*(\d+)\s*\)\s*$/);

  if (!beforeMatch) {
    throw new Error(`Invalid cart count before adding: ${beforeText}`);
  }

  const before = Number(beforeMatch[1]);

  // Find and click Add to Cart
  const addButton = page.locator(
    '.add-to-cart-panel .add-to-cart-button'
  );

  await addButton.waitFor({
    state: 'visible',
    timeout: 15000,
  });

  if (!(await addButton.isEnabled())) {
    throw new Error('Add to Cart button is disabled');
  }

  await addButton.click({
    timeout: 15000,
  });

  // Verify cart quantity increased
  await page.waitForFunction(
    (previousCount) => {
      const counter = document.querySelector(
        '.header-links .cart-qty'
      );

      if (!counter) return false;

      const match = counter.textContent.match(
        /^\s*\(\s*(\d+)\s*\)\s*$/
      );

      return match && Number(match[1]) > previousCount;
    },
    {
      timeout: 30000,
    },
    before
  );
}
