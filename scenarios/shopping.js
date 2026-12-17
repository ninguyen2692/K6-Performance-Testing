import { browser } from 'k6/browser';
import { check } from 'k6';
import { scenario, vu } from 'k6/execution';
import { login } from '../services/auth.js';
import { browseCategories, openProductDetails } from '../services/catalog.js';
import { addToCart, getProductQuantity } from '../services/shopping-cart.js';

export async function runShoppingScenario(accounts, products, metrics, forceAddToCart) {
  const journeyStart = Date.now();
  let page;
  let step = 'initialize';
  let succeeded = false;

  try {
    if (accounts.length === 0 || products.length === 0) {
      throw new Error('Shopping accounts or products are missing');
    }
    const account = accounts[vu.idInTest - 1];
    if (!account) {
      step = 'initialize: no account assigned to VU';
      throw new Error('No shopping account assigned to VU');
    }
    const product = products[scenario.iterationInTest % products.length];
    page = await browser.newPage();

    step = 'login';
    let stepStart = Date.now();
    await login(page, account);

    const logoutVisible = await page
      .getByRole('link', { name: 'Log out', exact: true })
      .isVisible();
    const loginPassed = check(logoutVisible, {
      'Login: user successfully logged in': (visible) => visible,
    });
    metrics.loginDuration.add(Date.now() - stepStart);

    if (!loginPassed) {
      throw new Error('Login failed');
    }

    step = 'browse categories';
    stepStart = Date.now();
    await browseCategories(page, product.categories);
    const productVisible = await page
      .getByRole('link', { name: product.name, exact: true })
      .isVisible();
    const categoryPassed = check(productVisible, {
      'Browse categories: product list is displayed': (visible) => visible,
    });
    metrics.browseDuration.add(Date.now() - stepStart);

    if (!categoryPassed) {
      throw new Error('Product list was not displayed');
    }

    step = 'product details';
    stepStart = Date.now();
    const productDetailsVisible = await openProductDetails(page, product.name);
    const detailsPassed = check(productDetailsVisible, {
      'Product details are displayed': (visible) => visible,
    });
    metrics.productDuration.add(Date.now() - stepStart);

    if (!detailsPassed) {
      throw new Error('Product details were not displayed');
    }

    if (forceAddToCart || Math.random() < 0.5) {
      step = 'cart quantity before adding';
      const productUrl = page.url();
      const before = await getProductQuantity(page, product.name);

      step = 'add to cart';
      await page.goto(productUrl);
      await addToCart(page);

      step = 'verify product quantity in cart';
      const after = await getProductQuantity(page, product.name);
      const cartActionPassed = check(after > before, {
        'Selected product quantity increased in cart': (increased) => increased,
      });

      if (!cartActionPassed) {
        throw new Error('Selected product quantity did not increase');
      }

      metrics.addToCartCount.add(1);
      console.log(`VU ${__VU} | Add to Cart`);
    } else {
      metrics.viewOnlyCount.add(1);
      console.log(`VU ${__VU} | View Only`);
    }

    succeeded = true;
    console.log(`VU ${__VU} | Iteration ${scenario.iterationInTest} | Completed`);
  } catch (error) {
    console.error(`VU ${__VU} | Shopping failed at step: ${step}`);
    throw new Error(`Shopping failed at step: ${step}`);
  } finally {
    try {
      if (page) {
        await page.close();
      }
    } catch (error) {
      succeeded = false;
      console.error(`VU ${__VU} | Shopping failed at step: close browser page`);
      throw new Error('Shopping failed at step: close browser page');
    } finally {
      metrics.journeyFailureRate.add(!succeeded);
      metrics.journeyDuration.add(Date.now() - journeyStart);
    }
  }
}
