import { expect, open, ready, test } from "./fixtures";

/** A page reached by a click is ready when React controls it and its stylesheet is applied. */
async function settled(page: import("@playwright/test").Page) {
  await page.waitForFunction(
    () =>
      document.readyState === "complete" &&
      [...document.querySelectorAll("link[rel=stylesheet]")].every(
        (link) => (link as HTMLLinkElement).sheet,
      ),
  );
  await ready(page);
}

const cards = (page: import("@playwright/test").Page) =>
  page.getByRole("main").getByRole("article");

/** On a phone the links sit behind the Menu button. */
async function menu(page: import("@playwright/test").Page) {
  await settled(page);
  const button = page.getByRole("button", { name: /^(Menu|เมนู)$/ });
  if ((await button.isVisible()) && (await button.getAttribute("aria-expanded")) === "false")
    await button.click();
}

test("home shows the picks and leads to the listings", async ({ page }) => {
  await open(page);
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Find the address");
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(3);
  await page.getByRole("link", { name: "Browse all listings" }).click();
  await expect(page).toHaveURL(/\/en\/listings$/);
  await expect(page.getByRole("status")).toHaveText("8 listings");
  await expect(cards(page)).toHaveCount(8);
  await settled(page);
});

test("filters: search, rent or sale and area narrow the list and their counts agree", async ({
  page,
}) => {
  await open(page, "/en/listings");
  const mode = page.getByRole("navigation", { name: "Rent or sale" });
  const area = page.getByRole("navigation", { name: "Area" });
  await expect(mode.getByRole("link", { name: /For rent/ })).toContainText("4");
  await expect(mode.getByRole("link", { name: /For sale/ })).toContainText("4");
  await expect(area.getByRole("link", { name: /Bangkok/ })).toContainText("3");

  await mode.getByRole("link", { name: /For rent/ }).click();
  await expect(page).toHaveURL(/mode=rent/);
  await expect(page.getByRole("status")).toHaveText("Showing 4 of 8 listings");
  await settled(page);
  await area.getByRole("link", { name: /Bangkok/ }).click();
  await expect(page).toHaveURL(/mode=rent&area=bangkok|area=bangkok&mode=rent/);
  await expect(page.getByRole("status")).toHaveText("Showing 2 of 8 listings");
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Affordable Condo for Rent" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Commercial Space for Rent" })).toBeVisible();
  await expect(page.getByText("฿18,000/month")).toBeVisible();
  // Each chip counts what it would show under the other filter: Bangkok has 2 rentals and 1 sale.
  await expect(mode.getByRole("link", { name: /^All/ })).toContainText("3");
  await expect(mode.getByRole("link", { name: /For rent/ })).toContainText("2");
  await expect(mode.getByRole("link", { name: /For sale/ })).toContainText("1");
  await expect(area.getByRole("link", { name: /^All areas/ })).toContainText("4");
  await expect(area.getByRole("link", { name: /Phuket/ })).toContainText("1");
  await expect(area.getByRole("link", { name: /Chiang Mai/ })).toContainText("0");

  await settled(page);
  // The search keeps the chosen filters, and every word must match.
  await page.getByRole("searchbox", { name: "Search listings" }).fill("commercial");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=commercial/);
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveText("Showing 1 of 8 listings");
  await settled(page);
  await page.getByRole("link", { name: "Clear", exact: true }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(cards(page)).toHaveCount(2);
  await settled(page);
});

test("a search with no result says so, and clearing brings everything back", async ({ page }) => {
  await open(page, "/en/listings");
  await page.getByRole("searchbox", { name: "Search listings" }).fill("zzzz-nothing");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "No listings match" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Showing 0 of 8 listings");
  await settled(page);
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(cards(page)).toHaveCount(8);
  await settled(page);
});

test("odd addresses are tolerated: unknown mode and area, markup in the search", async ({
  page,
}) => {
  await open(page, "/en/listings?mode=bogus&area=nowhere&q=%3Cscript%3Ealert(1)%3C/script%3E");
  await expect(page.getByRole("heading", { name: "No listings match" })).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Search listings" })).toHaveValue(
    "<script>alert(1)</script>",
  );
  await open(page, "/en/listings?mode=bogus&area=nowhere");
  await expect(page.getByRole("status")).toHaveText("8 listings");
  // Old links ?property=<id> go to the listing itself.
  await page.goto("/en/listings?property=3");
  await expect(page).toHaveURL(/\/en\/listings\/3$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Modern Townhouse in Chiang Mai",
  );
});

test("a listing page shows its facts and walks to the neighbours", async ({ page }) => {
  await open(page, "/en/listings");
  await page.getByRole("link", { name: "Luxury Condo in Central Bangkok" }).click();
  await expect(page).toHaveURL(/\/en\/listings\/1$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Luxury Condo in Central Bangkok",
  );
  await expect(page.getByText("฿15,000,000")).toBeVisible();
  await expect(page.getByText("3 bedrooms")).toBeVisible();
  await expect(page.getByText("2 bathrooms")).toBeVisible();
  await expect(page.getByText("120 sq m")).toBeVisible();
  await expect(page.getByText("Listed 15/01/2024")).toBeVisible();
  const pager = page.getByRole("navigation", { name: "More listings" });
  await expect(pager.getByRole("link", { name: /Previous listing/ })).toContainText(
    "Beachfront Villa in Phuket",
  );
  await expect(pager.getByRole("link", { name: /Next listing/ })).toHaveCount(0);
  await pager.getByRole("link", { name: /Previous listing/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beachfront Villa in Phuket");
  await expect(page.getByText("฿85,000/month")).toBeVisible();
  await page
    .getByRole("link", { name: /All listings/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/listings$/);
  await settled(page);
});

test("Thai: switching language keeps the page, Thai search words and prices work", async ({
  page,
}) => {
  await open(page, "/en/listings/2");
  await menu(page);
  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page).toHaveURL(/\/th\/listings\/2$/);
  await expect(page.locator("div[lang=th]")).toBeVisible();
  await expect(page.getByText("4 ห้องนอน")).toBeVisible();
  await expect(page.getByText("/เดือน")).toBeVisible();

  await open(page, "/th/listings");
  await expect(page.getByRole("status")).toHaveText("8 รายการ");
  await page.getByRole("searchbox", { name: "ค้นหารายการ" }).fill("ภูเก็ต");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("แสดง 1 จาก 8 รายการ");
  await expect(page.getByRole("link", { name: "Beachfront Villa in Phuket" })).toBeVisible();
  await menu(page);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/listings$/);
  await settled(page);
});

test("the menu opens on a phone by keyboard and closes on Escape; contact is honest", async ({
  page,
}, info) => {
  await open(page, "/en/contact");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact");
  // There is no form on this demo: nothing can be sent to anyone.
  await expect(page.locator("form input:not([type=search])")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Go to bookchaowalit.com" })).toHaveAttribute(
    "href",
    "https://bookchaowalit.com/",
  );
  if (info.project.name === "phone") {
    const button = page.getByRole("button", { name: "Menu" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("navigation", { name: "Site" }).getByRole("link", { name: "Listings" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  }
});

test("APIs, headers and real 404 pages", async ({ request }) => {
  const home = await request.get("/en");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toBe(
    "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com",
  );
  const properties = await (await request.get("/api/properties")).json();
  expect(properties).toHaveLength(8);
  expect((await (await request.get("/api/health")).json()).status).toBe("ok");
  for (const path of ["/no-such-page", "/fr", "/en/listings/999", "/th/listings/abc"]) {
    const missing = await request.get(path);
    expect(missing.status(), path).toBe(404);
    expect(await missing.text(), path).toContain("<h");
  }
});

test("each card photo is asked for at about the width it is shown", async ({ page }) => {
  await open(page, "/en/listings");
  for (const width of [320, 375, 660, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const slot = await page
      .locator(".ar-card-photo")
      .first()
      .evaluate((img: HTMLImageElement) => {
        // The length of the first `sizes` entry whose condition holds, turned into pixels by the browser.
        const length = img.sizes
          .split(/,\s*/)
          .map((entry) => entry.match(/^(?:(\([^)]*\))\s+)?(.+)$/)!)
          .find(([, query]) => !query || matchMedia(query).matches)![2];
        const probe = document.createElement("div");
        probe.style.width = length;
        document.body.append(probe);
        const said = probe.getBoundingClientRect().width;
        probe.remove();
        return { said, shown: img.clientWidth };
      });
    expect(Math.abs(slot.said - slot.shown), `${width}px: ${slot.said} for ${slot.shown}`).toBeLessThanOrEqual(5);
  }
});

test("with a classic scrollbar, no card photo is asked for narrower than it is shown", async ({
  page,
}) => {
  await open(page, "/en/listings");
  // A scrollbar takes about 15 px of the layout but not of the media queries; headless browsers draw none.
  await page.addStyleTag({ content: "html { padding-right: 15px }" });
  for (const width of [640, 950]) {
    await page.setViewportSize({ width, height: 900 });
    const slot = await page
      .locator(".ar-card-photo")
      .first()
      .evaluate((img: HTMLImageElement) => {
        const length = img.sizes
          .split(/,\s*/)
          .map((entry) => entry.match(/^(?:(\([^)]*\))\s+)?(.+)$/)!)
          .find(([, query]) => !query || matchMedia(query).matches)![2];
        const probe = document.createElement("div");
        probe.style.width = length;
        document.body.append(probe);
        const said = probe.getBoundingClientRect().width;
        probe.remove();
        return { said, shown: img.clientWidth };
      });
    expect(slot.said, `${width}px: ${slot.said} for ${slot.shown}`).toBeGreaterThanOrEqual(
      slot.shown - 5,
    );
  }
});
