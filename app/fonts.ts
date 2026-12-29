import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Font variables sit on <html>: the Reader shell tokens live on :root and read them from there.
export const nunito = {
  variable: "ff-nunito",
  preload: ["/fonts/nunito-latin.20fc9b6f.woff2"],
};

export const thaiLooped = {
  variable: "ff-thai-looped",
  preload: [],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
