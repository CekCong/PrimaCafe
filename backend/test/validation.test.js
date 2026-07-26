const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-only-secret-that-is-longer-than-thirty-two-characters";

const app = require("../src/app");
const pool = require("../database/databasePG");

let server;
let baseUrl;

const memberCookie = () => {
  const token = jwt.sign(
    { type: "member", memberId: 1 },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      audience: "prima-cafe-web",
      issuer: "prima-cafe-api",
      expiresIn: "5m",
    }
  );

  return `prima_cafe_session=${token}`;
};

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
});

test("member login rejects missing credentials", async () => {
  const response = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone: "91234567" }),
  });

  assert.equal(response.status, 400);
});

test("product lookup rejects a non-numeric ID", async () => {
  const response = await fetch(`${baseUrl}/products/not-a-number`);
  assert.equal(response.status, 400);
});

test("checkout rejects unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/orders/checkout`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ member_id: "invalid" }),
  });

  assert.equal(response.status, 401);
});

test("cart synchronization rejects unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/cart/sync`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone: "123" }),
  });

  assert.equal(response.status, 401);
});

test("staff order list rejects unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/orders/staff`);
  assert.equal(response.status, 401);
});

test("product availability changes reject unauthenticated requests", async () => {
  const response = await fetch(`${baseUrl}/products/1/availability`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ availability: false }),
  });

  assert.equal(response.status, 401);
});

test("members cannot access another member account", async () => {
  const response = await fetch(`${baseUrl}/members/2`, {
    headers: { cookie: memberCookie() },
  });

  assert.equal(response.status, 403);
});

test("member sessions cannot access staff routes", async () => {
  const response = await fetch(`${baseUrl}/orders/staff`, {
    headers: { cookie: memberCookie() },
  });

  assert.equal(response.status, 403);
});

test("untrusted browser origins are rejected", async () => {
  const response = await fetch(`${baseUrl}/orders/checkout`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://attacker.example",
    },
    body: "{}",
  });

  assert.equal(response.status, 403);
});
