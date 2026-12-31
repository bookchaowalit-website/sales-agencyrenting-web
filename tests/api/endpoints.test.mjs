// The site's own endpoints: /api/properties, /api/articles, /api/health, /sitemap.xml and /robots.txt.
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
const send = (path, init) => fetch(BASE + path, { redirect: "manual", ...init });
const json = async (path) => {
  const response = await send(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), /^application\/json/);
  return response.json();
};

test("properties: a list whose items have the fields a caller reads, and a query changes nothing", async () => {
  const properties = await json("/api/properties");
  assert.equal(new Set(properties.map((property) => property.id)).size, properties.length);
  for (const property of properties) {
    for (const [field, type] of [["id", "string"], ["title", "string"], ["price", "number"], ["location", "string"]]) {
      assert.equal(typeof property[field], type, `${property.id}.${field}`);
    }
    assert.ok(["rent", "sale"].includes(property.price_type), property.id);
  }
  assert.deepEqual(await json("/api/properties?limit=1&id=../x"), properties);
});

test("articles: a list", async () => {
  assert.ok(Array.isArray(await json("/api/articles")));
});

test("health: 200 JSON that is never cached", async () => {
  const response = await send("/api/health");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await json("/api/health")).status, "ok");
});

test("every writing method is 405 on the three routes", async () => {
  for (const path of ["/api/properties", "/api/articles", "/api/health"]) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      assert.equal((await send(path, { method, body: "{}" })).status, 405, `${method} ${path}`);
    }
  }
});

test("sitemap and robots answer, and robots keeps crawlers out of /api/", async () => {
  assert.match((await send("/sitemap.xml")).headers.get("content-type"), /xml/);
  assert.match(await (await send("/robots.txt")).text(), /^Disallow: \/api\/$/m);
});

test("unknown routes, listings and languages are 404", async () => {
  for (const path of ["/api", "/api/unknown", "/en/listings/no-such-id", "/fr", "/fr/listings", "/en/unknown"]) {
    assert.equal((await send(path)).status, 404, path);
  }
});
