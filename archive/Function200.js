import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.01'], // http errors should be less than 1%
    http_req_duration: ['p(95)<200'], // 95% of requests should be below 200ms
  },
};

export default function () {
  const res = http.get('https://k6.io');

  const checkRes = check(res, {
    'status is 200': (r) => r.status == 200,
  });

  if (checkRes)
    console.log('yes it is 200');
  else
    console.log('no it is: ' + res.status);

  sleep(1);
}