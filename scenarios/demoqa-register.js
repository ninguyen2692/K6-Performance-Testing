import { check } from 'k6';
import { DEMOQA_PASSWORD } from '../config/env.js';
import { createUser } from '../services/book-store.js';
import { generateUniqueUsername } from '../utils/data-generator.js';

export function runDemoqaRegisterScenario() {
  const userName = generateUniqueUsername();
  const response = createUser(userName, DEMOQA_PASSWORD);

  const registered = check(response, {
    'Register: status 201': (res) => res.status === 201,
    'Register: userID returned': (res) => res.status === 201 && Boolean(res.json('userID')),
  });

  if (!registered) {
    console.error(`Register failed for ${userName}: ${response.status} ${response.body}`);
  }
}
