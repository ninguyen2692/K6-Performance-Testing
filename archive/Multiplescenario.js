import http from 'k6/http';

export const options = {
  discardResponseBodies: true,
  scenarios: {
    // Scenario thứ 1 (chạy từ 0s -> 30s)
    scenario_01: {
      executor: 'constant-vus',
      exec: 'contacts_01',
      vus: 10,
      duration: '30s',
    },
    // Scenario thứ 2 (chạy độc lập, song song từ 0s)
    scenario_02: {
      executor: 'per-vu-iterations',
      exec: 'contacts_02',
      startTime: '10s',
      vus: 10,
      iterations: 20,
      maxDuration: '1m',
    },
  },
};

export function contacts_01() {
  http.get('https://apache.org', {
    tags: { my_custom_tag: 'contacts_01' },
  });
}

export function contacts_02() {
  http.get('https://apache.org', {
    tags: { my_custom_tag: 'contacts_02' },
  });
}