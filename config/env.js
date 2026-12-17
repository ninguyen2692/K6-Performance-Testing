const configuredBaseUrl = __ENV.BASE_URL || 'http://localhost:5000';

export const BASE_URL = configuredBaseUrl.replace(/\/+$/, '');

export const DEMOQA_URL = (__ENV.DEMOQA_URL || 'https://demoqa.com').replace(/\/+$/, '');
// demoqa rules: 8+ characters with upper, lower, digit and special character.
export const DEMOQA_PASSWORD = __ENV.DEMOQA_PASSWORD || 'Exam2@Test123';
