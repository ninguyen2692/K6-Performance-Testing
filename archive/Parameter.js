import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';

const data = new SharedArray('users data', function () {
  return JSON.parse(open('./data.json')).users;
});

export const options = {
  scenarios: {
    unique_users: {
      executor: 'shared-iterations',
      vus: 10,
      iterations: 100,
    },
  },
};

export default function () {
  const user = data[scenario.iterationInTest];
  console.log(`Iter ${scenario.iterationInTest + 1}: ${user.name} - ${user.password}`);
}