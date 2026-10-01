// k6 spike profile for the browse-and-cart path.
//
//   docker run --rm -i --network host grafana/k6 run \
//     -e BASE_URL=http://127.0.0.1:8080 - < checkout-spike.js
//
// setup() registers one buyer per VU, so every VU has its own session
// and cart, as real buyers would.
//
// Each virtual user gets its own client IP via X-Forwarded-For, the way
// real buyers arrive through Caddy. That only works when the API sees the
// load generator as a trusted proxy (loopback/private peer, see
// middleware.RealIP); otherwise every VU would share one IP and hit the
// per-IP rate limits, which is the limiter working, not a failure.
//
// Order placement itself (stock, credit, idempotency) is load-tested at
// the service layer by the race tests in internal/core.
import http from 'k6/http';
import { check, sleep } from 'k6';

const MAX_VUS = 100;

export const options = {
  setupTimeout: '180s', // 100 signups at bcrypt cost 12
  stages: [
    { duration: '1m', target: 20 },  // ramp
    { duration: '2m', target: MAX_VUS }, // spike to 5x
    { duration: '1m', target: 0 },   // cool down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
  },
};

const BASE = __ENV.BASE_URL || 'http://127.0.0.1:8080';
const ORIGIN = __ENV.ORIGIN || 'http://localhost:3000';

const clientIP = (n) => `198.51.100.${(n % 250) + 1}`;

export function setup() {
  const run = Date.now();
  const tokens = [];
  for (let i = 1; i <= MAX_VUS; i++) {
    const res = http.post(`${BASE}/api/v1/auth/register`, JSON.stringify({
      email: `load-${run}-${i}@test.local`,
      password: 'Load-Test-Passw0rd!',
      business_name: `Load Test Shop ${i}`,
    }), { headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'X-Forwarded-For': clientIP(i) } });
    check(res, { 'signup 201': (r) => r.status === 201 });
    // Tokens are only issued as HttpOnly cookies; the access token is
    // reused as a bearer token (the API accepts either).
    tokens.push(res.cookies.access_token[0].value);
  }
  return { tokens };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.tokens[(__VU - 1) % MAX_VUS]}`,
    Origin: ORIGIN,
    'Content-Type': 'application/json',
    'X-Forwarded-For': clientIP(__VU), // one client IP per VU
  };

  let r = http.get(`${BASE}/api/v1/products?limit=20`, { headers });
  check(r, { 'products 200': (res) => res.status === 200 });

  r = http.get(`${BASE}/api/v1/products/${1 + (__ITER % 5)}`, { headers });
  check(r, { 'product 200': (res) => res.status === 200 });

  r = http.post(`${BASE}/api/v1/cart/items`, JSON.stringify({ product_id: 1, quantity: 1 }), { headers });
  check(r, { 'add to cart 200': (res) => res.status === 200 });

  r = http.get(`${BASE}/api/v1/cart`, { headers });
  check(r, { 'cart 200': (res) => res.status === 200 });

  if (__ITER % 5 === 4) { // keep carts small
    r = http.del(`${BASE}/api/v1/cart`, null, { headers });
    check(r, { 'clear cart 200': (res) => res.status === 200 });
  }

  sleep(2 + Math.random() * 2); // think time: ~4 requests per 3s per buyer
}
