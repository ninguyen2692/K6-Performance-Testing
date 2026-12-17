import http from 'k6/http';
import { sleep } from 'k6';

export default function () {
  if (!__ENV.MY_HOSTNAME)
  {
    console.log("__ENV.MY_HOSTNAME is undefined");
  }
  else {
    const res = http.get(`http://${__ENV.MY_HOSTNAME}/`);
    console.log("calling websitr: ", __ENV.MY_HOSTNAME);
    sleep(1);
  }

  if (__ENV.meomeo)
  {
    console.log("Env parameter: ", __ENV.meomeo);
  }
}
//k6 run -e MY_HOSTNAME=k6.io -e meomeo=forTest env.js