// What the running site must refuse: unpublished articles, script from the address bar, framing by other sites
// and a redirect a caller can steer.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
// The path is appended as written, so that "//host" stays a path of this server.
const send = (path, init) => fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const text = async (path) => (await send(path)).text();

test("a draft article is served by no route and no page", async () => {
  const folder = new URL("../../content/articles/", import.meta.url);
  const drafts = readdirSync(folder)
    .map((file) => readFileSync(new URL(file, folder), "utf8"))
    .filter((source) => !/^published: true$/m.test(source))
    .map((source) => source.match(/^title: ["']?(.*?)["']?$/m)[1]);
  assert.ok(drafts.length > 0, "there is a draft to hide");
  const answers = await Promise.all(["/api/articles", "/en/articles", "/th/articles", "/sitemap.xml"].map(text));
  for (const title of drafts) for (const answer of answers) assert.ok(!answer.includes(title), title);
});

test("script in the search words, filters or old property link is never markup", async () => {
  for (const attack of ['"><img src=x onerror=alert(1)>', "</script><script>alert(2)</script>"]) {
    for (const name of ["q", "mode", "area", "property"]) {
      const response = await send(`/en/listings?${name}=${encodeURIComponent(attack)}`);
      assert.equal(response.status, 200, name);
      const html = await response.text();
      assert.ok(!html.includes("<img src=x"), `${name} ${attack}`);
      assert.ok(!html.includes("<script>alert(2)"), `${name} ${attack}`);
    }
  }
});

test("search words are cut at 80 characters", async () => {
  const html = await text(`/en/listings?q=${"a".repeat(80)}TAIL`);
  assert.ok(html.includes(`value="${"a".repeat(80)}"`));
});

test("the old property link redirects only to a property that exists", async () => {
  const known = await send("/en/listings?property=1");
  assert.equal(known.headers.get("location"), "/en/listings/1");
  for (const value of ["https://evil.example", "//evil.example", "../../x", "999", "1%0d%0aSet-Cookie:a=b"]) {
    const response = await send(`/en/listings?property=${value}`);
    assert.equal(response.status, 200, value);
    assert.equal(response.headers.get("location"), null, value);
    assert.equal(response.headers.get("set-cookie"), null, value);
  }
});

test("every answer carries the promised headers and is closed to other sites' scripts", async () => {
  for (const path of ["/en", "/api/properties", "/api/health", "/no-such-page"]) {
    const { headers } = await send(path, { headers: { origin: "https://evil.example" } });
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(headers.get("content-security-policy"), "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com", path);
    assert.equal(headers.get("access-control-allow-origin"), null, path);
  }
});

test("other redirects never leave our own sites", async () => {
  for (const path of ["/?url=https://evil.example", "/more-projects?url=https://evil.example", "//evil.example/", "/en//evil.example/"]) {
    let at = path;
    for (let hop = 0; hop < 4; hop++) {
      const location = (await send(at)).headers.get("location");
      if (!location) break;
      at = location;
      if (!location.startsWith("/") || location.startsWith("//")) break;
    }
    const origin = new URL(at, "https://agencyrenting.bookchaowalit.com").origin;
    assert.ok(["https://bookchaowalit.com", "https://agencyrenting.bookchaowalit.com"].includes(origin), `${path} → ${at}`);
  }
});
