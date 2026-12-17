import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { SHOPPING_THRESHOLDS } from '../../config/thresholds.js';
import { runShoppingScenario } from '../../scenarios/shopping.js';
import { loadCsv, loadJson, validateShoppingAccounts } from '../../utils/data-loader.js';

export const accounts = new SharedArray('shopping-accounts', () =>
  loadCsv('../data/register_accounts.csv')
);
const products = new SharedArray('shopping-products', () =>
  loadJson('../data/products.json')
);

const metrics = {
  journeyDuration: new Trend('shopping_journey_duration'),
  loginDuration: new Trend('login_duration'),
  browseDuration: new Trend('browse_duration'),
  productDuration: new Trend('product_details_duration'),
  addToCartCount: new Counter('add_to_cart_count'),
  viewOnlyCount: new Counter('view_only_count'),
  journeyFailureRate: new Rate('journey_failure_rate'),
};

const isSmoke = __ENV.SMOKE === '1';
const shoppingVus = isSmoke ? 1 : 10;
validateShoppingAccounts(accounts, shoppingVus);

export const options = {
  scenarios: {
    ecommerce_test: {
      executor: 'per-vu-iterations',
      vus: shoppingVus,
      iterations: isSmoke ? 1 : 10,
      gracefulStop: '30s',
      options: {
        browser: {
          type: 'chromium',
        },
      },
    },
  },
  thresholds: SHOPPING_THRESHOLDS,
};

export default async function () {
  await runShoppingScenario(accounts, products, metrics, isSmoke);
}
