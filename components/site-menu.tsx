"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type MenuLink = { href: string; label: string; current?: boolean };

/**
 * The site's top bar. On phones (up to 640px) the links sit behind one Menu button, so the bar stays one row;
 * from 641px the links are always shown. The button carries aria-expanded and aria-controls; Escape closes the
 * menu and puts focus back on the button. Styles: app/globals.css (.ar-top, .ar-menu-button, .ar-nav).
 */
export function SiteMenu({ name, tagline, home, links, hub, menuLabel }: { name: string; tagline?: string; home: string; links: MenuLink[]; hub: string; menuLabel: string }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();
  // Without JavaScript the button cannot work, so the links stay visible until the menu is ready.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (headerRef.current) headerRef.current.dataset.menu = "ready";
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && open) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  };

  return (
    <header ref={headerRef} className="rs-top ar-top" onKeyDown={onKeyDown}>
      <a className="rs-brand" href={home}>{name}{tagline ? <small>{tagline}</small> : null}</a>
      <button ref={buttonRef} className="ar-menu-button" type="button" aria-expanded={open} aria-controls={navId} onClick={() => setOpen((value) => !value)}>
        {menuLabel}
      </button>
      <nav id={navId} className="rs-nav ar-nav" aria-label="Site" data-open={open ? "true" : "false"}>
        <ul>
          {links.map((link) => <li key={link.href}><a href={link.href} aria-current={link.current ? "page" : undefined}>{link.label}</a></li>)}
          <li><a href={hub}>Bookchaowalit</a></li>
        </ul>
      </nav>
    </header>
  );
}
