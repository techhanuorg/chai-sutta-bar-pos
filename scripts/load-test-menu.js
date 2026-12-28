import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 100 },
    { duration: '30s', target: 500 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'https://chai-sutta-bar-demo.onrender.com';

export default function () {
  const menuRes = http.get(`${BASE_URL}/api/menu`);
  check(menuRes, {
    'menu status 200': (r) => r.status === 200,
    'menu has cache-control': (r) => Boolean(r.headers['Cache-Control']),
  });

  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'health status 200': (r) => r.status === 200,
  });

  sleep(0.5);
}
