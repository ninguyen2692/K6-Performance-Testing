import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
  const res = http.get('http://httpbin.org');

  const checkRes = check(res, {
    'status is 500': (r) => r.status == 500,
  });

  if (checkRes)
    console.log('yes it is 500');
  else
    console.log('no it is: ' + res.status);

  sleep(1);
}