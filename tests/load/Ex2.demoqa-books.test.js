
import { fail } from 'k6';
import { vu } from 'k6/execution';

import { DEMOQA_PASSWORD } from '../../config/env.js';
import { DEMOQA_BOOKS_THRESHOLDS } from '../../config/thresholds.js';
import { runDemoqaBookScenario } from '../../scenarios/demoqa-books.js';

import {
  createUser,
  deleteUser,
  generateToken,
  getBooks,
} from '../../services/book-store.js';

import { generateUniqueUsername } from '../../utils/data-generator.js';

const isSmoke = __ENV.SMOKE === '1';
const userCount = isSmoke ? 1 : 10;

export const options = {
  scenarios: {
    demoqa_books: isSmoke
      ? {
          executor: 'per-vu-iterations',
          vus: 1,
          iterations: 1,
          gracefulStop: '30s',
        }
      : {
          executor: 'constant-arrival-rate',
          rate: 5,
          timeUnit: '1s',
          duration: '30s',
          preAllocatedVUs: userCount,
          maxVUs: userCount,
          gracefulStop: '30s',
        },
  },

  thresholds: DEMOQA_BOOKS_THRESHOLDS,
};

// SETUP: Create 10 independent test accounts
export function setup() {
  const booksResponse = getBooks();

  if (booksResponse.status !== 200) {
    fail(`Cannot read book list: ${booksResponse.status}`);
  }

  const accounts = [];

  for (let index = 0; index < userCount; index += 1) {
    const userName = generateUniqueUsername();

    const response = createUser(userName, DEMOQA_PASSWORD);

    if (response.status !== 201) {
      fail(`Cannot create test account: ${response.status} ${response.body}`);
    }

    accounts.push({
      userName,
      userId: response.json('userID'),
    });
  }

  return {
    accounts,
    isbn: booksResponse.json('books.0.isbn'),
  };
}

// VU: Login -> Add Book -> Remove Book
export default function (data) {
  const account = data.accounts[(vu.idInTest - 1) % data.accounts.length];

  runDemoqaBookScenario(account, data.isbn);
}

// TEARDOWN: Delete all test accounts
export function teardown(data) {
  for (const account of data.accounts) {
    const tokenResponse = generateToken(
      account.userName,
      DEMOQA_PASSWORD,
      'teardown'
    );

    if (tokenResponse.status !== 200) {
      console.error(`Cannot generate cleanup token for ${account.userName}`);
      continue;
    }

    const token = tokenResponse.json('token');

    const response = deleteUser(account.userId, token);

    if (response.status !== 204) {
      console.error(`Cannot delete test user ${account.userName}: ${response.status}`);
    }
  }
}
