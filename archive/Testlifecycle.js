//lifeCycle.js
// 1. init code
import { sleep } from 'k6';

export const options = {
  stages: [
    { duration: '5s', target: 3 },
  ],
};

export function setup() {
  // 2. setup code
  console.log("setup");
}

export default function (data) {
  // 3. VU code
  console.log(" Default function");
  sleep(1);
}

export function teardown(data) {
  // 4. teardown code
  console.log("teardown");
}