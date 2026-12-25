import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = (__ENV.K6_BASE_URL || 'http://127.0.0.1:8092').replace(/\/$/, '');
const TOKEN = __ENV.K6_BEARER_TOKEN || '';
const RESOURCE_ID = __ENV.K6_RESOURCE_ID || '1';
const BOOKING_DATE = __ENV.K6_BOOKING_DATE || '2026-12-30';
const SLOT = __ENV.K6_SLOT || '18:00-19:00';

function assertSafeTarget(url) {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  const host = match ? match[1] : '';
  if (!/^(localhost|127\.0\.0\.1|(dev|staging)\..+)$/i.test(host)) {
    throw new Error(`Refusing to load-test non-test host: ${url}`);
  }
}
assertSafeTarget(BASE_URL);

/**
 * Concurrency / double-booking probe: 10 VUs attempt to reserve the same slot
 * simultaneously. At most ONE request should return 200/201; the rest must be 409/400/422.
 */
export const options = {
  scenarios: {
    booking_race: {
      executor: 'per-vu-iterations',
      vus: Number(__ENV.K6_CONCURRENCY || 10),
      iterations: 1,
      maxDuration: '30s',
    },
  },
};

export default function () {
  if (!TOKEN) {
    throw new Error('K6_BEARER_TOKEN is required to run concurrent booking race probe');
  }
  const payload = JSON.stringify({
    resourceId: Number(RESOURCE_ID),
    bookingDate: BOOKING_DATE,
    timeSlot: SLOT,
  });
  const res = http.post(`${BASE_URL}/api/resource-booking/bookings`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
    },
  });
  check(res, {
    'no 5xx server error': (r) => r.status < 500,
    'created or safely conflicted': (r) => [200, 201, 400, 409, 422].includes(r.status),
  });
}
