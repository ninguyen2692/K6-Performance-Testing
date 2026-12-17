import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { scenario } from 'k6/execution';

const BASE_URL = 'http://localhost:5000';

const users = new SharedArray('users', function () {
  return JSON.parse(open('./users.json')).users;
});

export const options = {
  scenarios: {
    register_scenario: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 5 }, // Ramp up 10s lên 5 users
        { duration: '1m', target: 5 },  // Giữ tải 5 users trong 1 phút
        { duration: '10s', target: 0 }, // Ramp down 10s về 0
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const templateUser = users[scenario.iterationInTest % users.length];
  const uniqueEmail = `user_${__VU}_${__ITER}_${Date.now()}@test.com`;

  group('01_Register_New_Account', function () {
    const getRes = http.get(`${BASE_URL}/register`);
    check(getRes, {
      'GET trang Register status 200': (r) => r.status === 200,
    });

    const token = getRes
      .html()
      .find('input[name="__RequestVerificationToken"]')
      .first()
      .attr('value');

    const postRes = http.post(`${BASE_URL}/register`, {
      FirstName: templateUser.firstName,
      LastName: templateUser.lastName,
      Email: uniqueEmail,
      Password: templateUser.password,
      ConfirmPassword: templateUser.password,
      __RequestVerificationToken: token,
    });

    // Lưu kết quả kiểm tra vào biến isSuccess
    const isSuccess = check(postRes, {
      'POST Register status 200': (r) => r.status === 200,
      'Đăng ký hoàn tất (Your registration completed)': (r) =>
        r.body.includes('Your registration completed'),
    });

    // In thông tin user đăng ký thành công ra console (và lưu trên tab Logs của Grafana Cloud)
    if (isSuccess) {
      console.log(
        `[SUCCESS] VU ${__VU} | Email: ${uniqueEmail} | Pass: ${templateUser.password} | Name: ${templateUser.firstName} ${templateUser.lastName}`
      );
    } else {
      console.log(`[FAILED] VU ${__VU} | Email: ${uniqueEmail} | Status: ${postRes.status}`);
    }
  });

  sleep(1);
}