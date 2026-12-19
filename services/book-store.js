
import http from 'k6/http';
import { DEMOQA_URL } from '../config/env.js';

function params(name, token, phase = 'business') {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return {
    headers,
    tags: {
      name,
      phase,
    },
  };
}

// SETUP
export function createUser(userName, password) {
  return http.post(
    `${DEMOQA_URL}/Account/v1/User`,
    JSON.stringify({ userName, password }),
    params('POST /Account/v1/User', null, 'setup')
  );
}

export function getBooks() {
  return http.get(
    `${DEMOQA_URL}/BookStore/v1/Books`,
    params('GET /BookStore/v1/Books', null, 'setup')
  );
}

// LOGIN
export function generateToken(userName, password, phase = 'login') {
  return http.post(
    `${DEMOQA_URL}/Account/v1/GenerateToken`,
    JSON.stringify({ userName, password }),
    params('POST /Account/v1/GenerateToken', null, phase)
  );
}

// BUSINESS
export function addBook(userId, isbn, token) {
  return http.post(
    `${DEMOQA_URL}/BookStore/v1/Books`,
    JSON.stringify({
      userId,
      collectionOfIsbns: [{ isbn }],
    }),
    params('POST /BookStore/v1/Books', token, 'business')
  );
}

export function removeBook(userId, isbn, token) {
  return http.del(
    `${DEMOQA_URL}/BookStore/v1/Book`,
    JSON.stringify({ userId, isbn }),
    params('DELETE /BookStore/v1/Book', token, 'business')
  );
}

// TEARDOWN
export function deleteUser(userId, token) {
  return http.del(
    `${DEMOQA_URL}/Account/v1/User/${userId}`,
    null,
    params('DELETE /Account/v1/User/{UUID}', token, 'teardown')
  );
}
