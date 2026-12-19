
import { browser } from 'k6/browser';
import { check } from 'k6';
import { scenario, vu } from 'k6/execution';

import { login } from '../services/auth.js';

import {
  browseCategories,
  openProductDetails,
} from '../services/catalog.js';

import { addToCart } from '../services/shopping-cart.js';

export async function runShoppingScenario(
  accounts,
  products,
  metrics,
  forceAddToCart
) {
  const journeyStart = Date.now();

  let page;
  let step = 'initialize';
  let succeeded = false;
  let cleanupFailed = false;

  try {
    // Validate test data
    if (accounts.length === 0 || products.length === 0) {
      throw new Error('Shopping accounts or products are missing');
    }

    // Assign account to each VU
    const account = accounts[vu.idInTest - 1];

    if (!account) {
      throw new Error(`No account assigned to VU ${vu.idInTest}`);
    }

    // Select product for current iteration
    const product =
      products[scenario.iterationInTest % products.length];

    page = await browser.newPage();

    // STEP 1: Login
    step = 'login';
    let stepStart = Date.now();

    await login(page, account);

    const logoutLink = page.getByRole('link', {
      name: 'Log out',
      exact: true,
    });

    await logoutLink.waitFor({
      state: 'visible',
      timeout: 30000,
    });

    const loginPassed = check(
      await logoutLink.isVisible(),
      {
        'Login: user successfully logged in': (visible) => visible,
      }
    );

    metrics.loginDuration.add(Date.now() - stepStart);

    if (!loginPassed) {
      throw new Error('Login failed');
    }

    // STEP 2: Browse categories
    step = 'browse categories';
    stepStart = Date.now();

    await browseCategories(page, product.categories);

    const productLink = page.getByRole('link', {
      name: product.name,
      exact: true,
    });

    await productLink.waitFor({
      state: 'visible',
      timeout: 30000,
    });

    const categoryPassed = check(
      await productLink.isVisible(),
      {
        'Browse categories: product list is displayed': (visible) => visible,
      }
    );

    metrics.browseDuration.add(Date.now() - stepStart);

    if (!categoryPassed) {
      throw new Error('Product list was not displayed');
    }

    // STEP 3: Open product details
    step = 'product details';
    stepStart = Date.now();

    const productDetailsVisible =
      await openProductDetails(page, product.name);

    const detailsPassed = check(
      productDetailsVisible,
      {
        'Product details are displayed': (visible) => visible,
      }
    );

    metrics.productDuration.add(Date.now() - stepStart);

    if (!detailsPassed) {
      throw new Error('Product details were not displayed');
    }

    // STEP 4: Add to Cart or View Only
    if (forceAddToCart || Math.random() < 0.5) {
      step = 'add to cart';

      await addToCart(page);

      metrics.addToCartCount.add(1);

      console.log(
        `VU ${vu.idInTest} | Add to Cart`
      );
    } else {
      metrics.viewOnlyCount.add(1);

      console.log(
        `VU ${vu.idInTest} | View Only`
      );
    }

    succeeded = true;

    console.log(
      `VU ${vu.idInTest} | Iteration ${scenario.iterationInTest} | Completed`
    );

  } catch (error) {
    console.error(
      `VU ${vu.idInTest} | Failed at step: ${step}`
    );

    console.error(`Original error: ${String(error)}`);

    if (error && error.stack) {
      console.error(error.stack);
    }

    throw error;

  } finally {
    // Record journey metrics
    metrics.journeyFailureRate.add(!succeeded);
    metrics.journeyDuration.add(Date.now() - journeyStart);

    // Close browser page
    if (page) {
      try {
        await page.close();
      } catch (closeError) {
        cleanupFailed = true;

        console.error(
          `VU ${vu.idInTest} | Failed to close page: ${String(closeError)}`
        );
      }
    }

    metrics.browserCleanupFailureRate.add(cleanupFailed);
  }
}
