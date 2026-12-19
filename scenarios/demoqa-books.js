
import { check, group } from 'k6';

import { DEMOQA_PASSWORD } from '../config/env.js';

import {
  addBook,
  generateToken,
  removeBook,
} from '../services/book-store.js';

export function runDemoqaBookScenario(account, isbn) {
  let token;

  // 1. LOGIN
  group('Login', () => {
    const response = generateToken(
      account.userName,
      DEMOQA_PASSWORD
    );

    // DemoQA may return 200 even when credentials are invalid.
    const loggedIn = check(response, {
      'Login: token returned': (res) =>
        res.status === 200 && Boolean(res.json('token')),
    });

    if (loggedIn) {
      token = response.json('token');
    }
  });

  // Stop if login fails
  if (!token) {
    return;
  }

  // 2. CREATE RECORD
  let bookAdded = false;

  group('Create record', () => {
    const response = addBook(
      account.userId,
      isbn,
      token
    );

    bookAdded = check(response, {
      'Add book: status 201': (res) => res.status === 201,
    });

    if (!bookAdded) {
      console.error(
        `Add book failed: ${response.status} ${response.body}`
      );
    }
  });

  // 3. CLEAN UP RECORD
  // Only remove the book if adding it succeeded.
  if (bookAdded) {
    group('Clean up record', () => {
      const response = removeBook(
        account.userId,
        isbn,
        token
      );

      check(response, {
        'Remove book: status 204': (res) => res.status === 204,
      });
    });
  }

  // 4. LOGOUT
  // DemoQA does not provide a logout API.
  // The token is discarded when this iteration ends.
}
