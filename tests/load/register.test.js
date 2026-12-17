import { SharedArray } from 'k6/data';
import { REGISTER_TEST_THRESHOLDS } from '../../config/thresholds.js';
import { runRegisterScenario } from '../../scenarios/register.js';
import { loadCsv } from '../../utils/data-loader.js';

const users = new SharedArray('registration-users', () =>
  loadCsv('../data/users.csv')
);

const isSmoke = __ENV.SMOKE === '1';

export const options = {
  scenarios: {
    registration: isSmoke
      ? {
          executor: 'per-vu-iterations',
          vus: 1,
          iterations: 1,
        }
      : {
          executor: 'ramping-vus',
          startVUs: 0,
          stages: [
            { duration: '10s', target: 5 },
            { duration: '1m', target: 5 },
            { duration: '10s', target: 0 },
          ],
        },
  },

  thresholds: REGISTER_TEST_THRESHOLDS,
};

export default function () {
  runRegisterScenario(users);
}