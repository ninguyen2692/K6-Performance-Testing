export const REGISTER_THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<1500'],
  checks: ['rate>0.99'],
};

export const REGISTER_TEST_THRESHOLDS = {
  checks: ['rate==1'],
  http_req_failed: ['rate==0'],
};

export const SHOPPING_THRESHOLDS = {
  shopping_journey_duration: ['p(95)<15000'],
  login_duration: ['p(95)<5000'],
  browse_duration: ['p(95)<8000'],
  product_details_duration: ['p(95)<8000'],
  journey_failure_rate: ['rate<0.05'],
  checks: ['rate>0.95'],
};

const { checks: shoppingChecks, ...shoppingMetrics } = SHOPPING_THRESHOLDS;

export const COMBINED_THRESHOLDS = {
  ...shoppingMetrics,
  'checks{scenario:register}': REGISTER_TEST_THRESHOLDS.checks,
  'http_req_failed{scenario:register}': REGISTER_TEST_THRESHOLDS.http_req_failed,
  'checks{scenario:current_user}': shoppingChecks,
};

export const DEMOQA_REGISTER_THRESHOLDS = {
  checks: ['rate==1'],
  http_req_failed: ['rate==0'],
  http_req_duration: ['p(95)<3000'],
};

export const DEMOQA_BOOKS_THRESHOLDS = {
  checks: ['rate>0.99'],
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<3000'],
  // Any dropped iteration means the 5 iterations/second rate was not kept.
  dropped_iterations: ['count==0'],
};
