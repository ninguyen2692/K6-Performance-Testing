import http from 'k6/http';
import { BASE_URL } from '../config/env.js';
import { extractRequestVerificationToken } from '../utils/correlation.js';

export function registerCustomer(user) {
  const formResponse = http.get(`${BASE_URL}/register`);
  if (formResponse.status !== 200) {
    throw new Error(`Register form returned status ${formResponse.status}`);
  }

  const token = extractRequestVerificationToken(formResponse);
  const response = http.post(`${BASE_URL}/register`, {
    FirstName: user.firstName,
    LastName: user.lastName,
    Email: user.email,
    Password: user.password,
    ConfirmPassword: user.password,
    __RequestVerificationToken: token,
  });

  return { formResponse, response };
}
