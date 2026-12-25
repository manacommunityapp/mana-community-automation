import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.K6_BASE_URL || 'http://127.0.0.1:8092').replace(/\/$/, '');
const TOKEN = __ENV.K6_BEARER_TOKEN || '';

function assertSafeTarget(url) {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  const host = match ? match[1] : '';
  if (!/^(localhost|127\.0\.0\.1|(dev|staging)\..+)$/i.test(host)) {
    throw new Error(`Refusing to load-test non-test host: ${url}`);
  }
}
assertSafeTarget(BASE_URL);

export const options = {
  stages: [
    { duration: '1m', target: Number(__ENV.K6_TARGET_VUS || 50) },
    { duration: '3m', target: Number(__ENV.K6_TARGET_VUS || 50) },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(50)<300', 'p(95)<800', 'p(99)<1500'],
  },
};

export default function () {
  const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
  const batch = http.batch([
    ['GET', `${BASE_URL}/actuator/health`, null, {}],
    ['GET', `${BASE_URL}/api/auth/public-key`, null, {}],
    ['GET', `${BASE_URL}/api/v1/notices`, null, { headers }],
    ['GET', `${BASE_URL}/api/events`, null, { headers }],
  ]);

  check(batch[0], { 'health 200': (r) => r.status === 200 });
  check(batch[1], { 'public-key 200': (r) => r.status === 200 });
  check(batch[2], {
    'notices expected status': (r) => (TOKEN ? r.status === 200 : r.status === 401 || r.status === 403),
  });
  check(batch[3], {
    'events expected status': (r) => (TOKEN ? r.status === 200 : r.status === 401 || r.status === 403),
  });

  sleep(0.5);
}
