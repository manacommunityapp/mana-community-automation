import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.K6_BASE_URL || 'http://127.0.0.1:8092').replace(/\/$/, '');
const MATCH_ID = __ENV.K6_MATCH_ID || '1';
const TOKEN = __ENV.K6_BEARER_TOKEN || '';

function assertSafeTarget(url) {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  const host = match ? match[1] : '';
  if (!/^(localhost|127\.0\.0\.1|(dev|staging)\..+)$/i.test(host)) {
    throw new Error(`Refusing to load-test non-test host: ${url}`);
  }
}
assertSafeTarget(BASE_URL);

/**
 * Simulates concurrent live-score viewers polling the Sports Scoring endpoint.
 * Scale K6_PEAK_VUS up to 10000 in an isolated staging cluster before claiming capacity.
 */
export const options = {
  scenarios: {
    live_score_viewers: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: Number(__ENV.K6_PEAK_VUS || 100) },
        { duration: '2m', target: Number(__ENV.K6_PEAK_VUS || 100) },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
  },
};

export default function () {
  const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
  const res = http.get(`${BASE_URL}/api/sports/matches/${MATCH_ID}`, { headers });
  check(res, {
    'match read non-5xx': (r) => r.status < 500,
    'expected status': (r) =>
      TOKEN ? r.status === 200 || r.status === 404 : r.status === 200 || r.status === 401 || r.status === 403,
  });
  sleep(1);
}
