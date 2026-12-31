// The properties route, the listing pages in both languages, their filters and the sitemap of one running build agree.
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
const properties = await (await fetch(`${BASE}/api/properties`)).json();
const ids = (list) => list.map((property) => property.id).sort();
const listed = async (path, locale = "en") => {
  const response = await fetch(BASE + path);
  assert.equal(response.status, 200, path);
  return [...(await response.text()).matchAll(new RegExp(`class="ar-card-link" href="/${locale}/listings/([^"]+)"`, "g"))].map((match) => match[1]).sort();
};

test("both languages list every property of the route, and each has its own page", async () => {
  assert.ok(properties.length > 0);
  for (const locale of ["en", "th"]) {
    assert.deepEqual(await listed(`/${locale}/listings`, locale), ids(properties));
    for (const property of properties) {
      const response = await fetch(`${BASE}/${locale}/listings/${property.id}`);
      assert.equal(response.status, 200, property.id);
      const html = await response.text();
      assert.ok(html.includes(`>${property.title}</h1>`), `${locale} ${property.id}: title`);
      assert.ok(html.includes(property.location), `${locale} ${property.id}: location`);
    }
  }
});

test("rent, sale, area and search words narrow the page to the matching properties of the route", async () => {
  for (const mode of ["rent", "sale"]) {
    assert.deepEqual(await listed(`/en/listings?mode=${mode}`), ids(properties.filter((property) => property.price_type === mode)), mode);
  }
  const phuket = properties.filter((property) => property.location.includes("Phuket"));
  assert.deepEqual(await listed("/en/listings?area=phuket"), ids(phuket));
  assert.deepEqual(await listed("/en/listings?q=phuket+villa"), ids(phuket));
  assert.deepEqual(await listed("/en/listings?area=phuket&mode=sale"), ids(phuket.filter((property) => property.price_type === "sale")));
  assert.deepEqual(await listed("/en/listings?q=no-such-word-anywhere"), []);
  assert.deepEqual(await listed("/en/listings?mode=unknown&area=unknown"), ids(properties));
});

test("an old ?property= link goes to that property's page", async () => {
  const [{ id, title }] = properties;
  const response = await fetch(`${BASE}/th/listings?property=${id}`);
  assert.equal(new URL(response.url).pathname, `/th/listings/${id}`);
  assert.ok((await response.text()).includes(`>${title}</h1>`));
});

test("every address of the sitemap answers, with one page per property", async () => {
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  assert.deepEqual(
    paths.filter((path) => path.startsWith("/en/listings/")).sort(),
    ids(properties).map((id) => `/en/listings/${id}`),
  );
  for (const path of paths) {
    assert.equal((await fetch(BASE + path)).status, 200, path);
    assert.equal((await fetch(BASE + path.replace(/^\/en/, "/th"))).status, 200, `th ${path}`);
  }
});
