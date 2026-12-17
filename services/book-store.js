import http from 'k6/http';
import { DEMOQA_URL } from '../config/env.js';

function params(name, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return { headers, tags: { name } };
}

export function createUser(userName, password) {
  return http.post(
    `${DEMOQA_URL}/Account/v1/User`,
    JSON.stringify({ userName, password }),
    params('POST /Account/v1/User')
  );
}

export function generateToken(userName, password) {
  return http.post(
    `${DEMOQA_URL}/Account/v1/GenerateToken`,
    JSON.stringify({ userName, password }),
    params('POST /Account/v1/GenerateToken')
  );
}

export function getBooks() {
  return http.get(`${DEMOQA_URL}/BookStore/v1/Books`, params('GET /BookStore/v1/Books'));
}

export function addBook(userId, isbn, token) {
  return http.post(
    `${DEMOQA_URL}/BookStore/v1/Books`,
    JSON.stringify({ userId, collectionOfIsbns: [{ isbn }] }),
    params('POST /BookStore/v1/Books', token)
  );
}

export function removeBook(userId, isbn, token) {
  return http.del(
    `${DEMOQA_URL}/BookStore/v1/Book`,
    JSON.stringify({ userId, isbn }),
    params('DELETE /BookStore/v1/Book', token)
  );
}

export function deleteUser(userId, token) {
  return http.del(
    `${DEMOQA_URL}/Account/v1/User/${userId}`,
    null,
    params('DELETE /Account/v1/User/{UUID}', token)
  );
}
