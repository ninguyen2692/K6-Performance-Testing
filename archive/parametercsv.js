import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';

const csvData = new SharedArray('csv users', function () {
  const lines = open('./data.csv').trim().split('\n');
  // Bỏ qua dòng tiêu đề đầu tiên (username,password) và tách từng cột bằng dấu phẩy
  return lines.slice(1).map((line) => {
    const [username, password] = line.trim().split(',');
    return { username, password };
  });
});

export const options = {
  scenarios: {
    unique_csv_users: {
      executor: 'shared-iterations',
      vus: 10,
      iterations: 100, // Chạy đúng 100 dòng CSV không trùng
    },
  },
};

export default function () {
  const user = csvData[scenario.iterationInTest];
  console.log(`Iter ${scenario.iterationInTest + 1}: ${user.username} - ${user.password}`);

  const res = http.post('https://httpbin.org/post', {
    login: user.username,
    password: user.password,
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(1);
}