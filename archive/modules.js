//modules.js
import http from 'k6/http'; //built-in modules
import { check, sleep } from 'k6';
import { randomIntBetween } from './utils.js'; //local file modules
import { randomString } from 'https://jslib.k6.io/k6-utils/1.0.0/index.js'; // remote https modules

export default function () {
  console.log("randomIntBetween: ", randomIntBetween(3, 50));
  console.log("randomIntBetween: ", randomIntBetween(3, 50));
  console.log("randomIntBetween: ", randomIntBetween(3, 50));

  console.log("randomString: ", randomString(5));
  console.log("randomString: ", randomString(5));
  console.log("randomString: ", randomString(5));
}