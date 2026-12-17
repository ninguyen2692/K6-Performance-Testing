import { check, group } from 'k6';
import { DEMOQA_PASSWORD } from '../config/env.js';
import { addBook, generateToken, removeBook } from '../services/book-store.js';

export function runDemoqaBookScenario(account, isbn) {
  let token;

  group('Login', () => {
    const response = generateToken(account.userName, DEMOQA_PASSWORD);
    // GenerateToken answers 200 even for bad credentials, so check the token too.
    const loggedIn = check(response, {
      'Login: token returned': (res) => res.status === 200 && Boolean(res.json('token')),
    });
    if (loggedIn) {
      token = response.json('token');
    }
  });

  if (!token) {
    return;
  }

  group('Create record', () => {
    const response = addBook(account.userId, isbn, token);
    const added = check(response, {
      'Add book: status 201': (res) => res.status === 201,
    });
    if (!added) {
      console.error(`Add book failed: ${response.status} ${response.body}`);
    }
  });

  // Always remove the book so this account can add it again next iteration.
  group('Clean up record', () => {
    check(removeBook(account.userId, isbn, token), {
      'Remove book: status 204': (res) => res.status === 204,
    });
  });

  // Logout: demoqa has no logout API, so the token is discarded with this iteration.
}
