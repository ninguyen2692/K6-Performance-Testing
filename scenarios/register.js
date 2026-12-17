import { check, group, sleep } from 'k6';
import { scenario } from 'k6/execution';
import { registerCustomer } from '../services/customer.js';
import { generateUniqueEmail } from '../utils/data-generator.js';

export function runRegisterScenario(users) {
  if (users.length === 0) {
    throw new Error('No registration users found in data/users.csv');
  }

  const templateUser = users[scenario.iterationInTest % users.length];
  const user = {
    ...templateUser,
    email: generateUniqueEmail(),
  };

  group('Register new account', () => {
    const { formResponse, response } = registerCustomer(user);
    check(formResponse, {
      'GET Register form status 200': (res) => res.status === 200,
    });

    const isSuccess = check(response, {
      'POST Register status 200': (res) => res.status === 200,
      'Registration completed': (res) =>
        typeof res.body === 'string' &&
        res.body.includes('Your registration completed'),
    });

    if (isSuccess) {
      console.log(`[SUCCESS] VU ${__VU} | Email: ${user.email}`);
    } else {
      console.error(
        `[FAILED] VU ${__VU} | Email: ${user.email} | Status: ${response.status}`
      );
    }
  });

  sleep(1);
}
