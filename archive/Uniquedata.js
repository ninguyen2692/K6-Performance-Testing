import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';
import http from 'k6/http';

const data = new SharedArray('users', function () {
  return JSON.parse(open('./data.json')).users;
});

export const options = {
  scenarios: {
    'use-all-the-data': {
      executor: 'shared-iterations',
      vus: 4,
      iterations: 16, // data.length
      maxDuration: '1h',
    },
  },
};

export default function () {
  // this is unique even in the cloud
  const user = data[scenario.iterationInTest]; // This is key to get unique data
  console.log(`user ${__VU}: ${JSON.stringify(user)}`);
  let res1 = http.get('https://apache.org');
  //const user01 = data[scenario.iterationInTest];
  //console.log(`user ${__VU}: ${JSON.stringify(user01)}`);
}