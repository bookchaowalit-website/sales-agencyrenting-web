// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { SiteMenu } from "@/components/site-menu";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const links = [
  { href: "/en/listings", label: "Listings", current: true },
  { href: "/en/about", label: "About" },
];

let mounted: { root: Root; container: HTMLElement } | undefined;

afterEach(async () => {
  if (!mounted) return;
  await act(async () => mounted?.root.unmount());
  mounted.container.remove();
  mounted = undefined;
});

async function mount() {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(<SiteMenu name="Agency Renting" home="/en" hub="https://bookchaowalit.com/" menuLabel="Menu" links={links} />);
  });
  return { button: container.querySelector("button") as HTMLButtonElement, nav: container.querySelector("nav") as HTMLElement };
}

describe("SiteMenu", () => {
  it("starts closed, opens and closes with the button, and says so with aria-expanded", async () => {
    const { button, nav } = await mount();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(nav.dataset.open).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(nav.id);

    await act(async () => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(nav.dataset.open).toBe("true");

    await act(async () => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(nav.dataset.open).toBe("false");
  });

  it("closes on Escape and puts focus back on the button", async () => {
    const { button, nav } = await mount();
    await act(async () => button.click());
    await act(async () => {
      button.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(nav.dataset.open).toBe("false");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("keeps the current page marked and the hub link last", async () => {
    const { nav } = await mount();
    const anchors = Array.from(nav.querySelectorAll("a"));
    expect(anchors.map((anchor) => anchor.textContent)).toEqual(["Listings", "About", "Bookchaowalit"]);
    expect(anchors[0].getAttribute("aria-current")).toBe("page");
    expect(anchors[1].getAttribute("aria-current")).toBeNull();
  });
});
