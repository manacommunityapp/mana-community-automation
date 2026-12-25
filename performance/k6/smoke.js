import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.K6_BASE_URL || 'http://127.0.0.1:8092').replace(/\/$/, '');

function assertSafeTarget(url) {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  const host = match ? match[1] : '';
  if (!/^(localhost|127\.0\.0\.1|(dev|staging)\..+)$/i.test(host)) {
    throw new Error(`Refusing to load-test non-test host: ${url}`);
  }
}
assertSafeTarget(BASE_URL);

export const options = {
  vus: Number(__ENV.K6_VUS || 5),
  duration: __ENV.K6_DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(50)<250', 'p(95)<600', 'p(99)<1200'],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/actuator/health`);
  check(health, {
    'health 200': (r) => r.status === 200,
    'health UP': (r) => r.json('status') === 'UP',
  });

  const pubKey = http.get(`${BASE_URL}/api/auth/public-key`);
  check(pubKey, {
    'public-key 200': (r) => r.status === 200,
    'public-key has key': (r) => Boolean(r.json('publicKey')),
  });

  const guarded = http.get(`${BASE_URL}/api/procurement-hub/supplier/me`);
  check(guarded, {
    'protected returns 401': (r) => r.status === 401,
  });

  sleep(0.5);
}
