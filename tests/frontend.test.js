// The frontend's tests: `npm test`. Node's own runner, so nothing to install.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");
const layout = readFileSync(join(root, "resources/views/layouts/app.view.html"), "utf8");
const css = readFileSync(join(root, "resources/css/app.css"), "utf8");

/** Rules without comments and spacing, so only what they say is compared. */
const rules = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};:]) ?/g, "$1").trim();

/** How far two colours are apart, as WCAG counts it. Text needs 4.5. */
function contrast(a, b) {
  const luminance = (hex) => {
    const [red, green, blue] = hex.match(/[0-9a-f]{2}/gi).map((part) => {
      const value = parseInt(part, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test("the script says it loaded", async (t) => {
  const debug = t.mock.method(console, "debug", () => {});
  await import("../resources/js/app.js");
  assert.deepEqual(debug.mock.calls.map((call) => call.arguments), [["rainier-sample: assets loaded"]]);
});

test("the page looks the same before Vite has run", () => {
  assert.equal(rules(layout.match(/<style>([\s\S]*?)<\/style>/)[1]), rules(css));
});

test("a link can be read on white", () => {
  const [, colour] = css.match(/\ba \{\s*color: (#[0-9a-f]+);/);
  assert.ok(contrast(colour, "#ffffff") >= 4.5, `${colour} is ${contrast(colour, "#ffffff").toFixed(2)} to 1`);
});

test("the layout has what a screen reader starts from", () => {
  for (const part of ['<html lang="en">', "<title>@yield('title')</title>", 'content="width=device-width, initial-scale=1"', "<main>", "<h1>"]) {
    assert.ok(layout.includes(part), part);
  }
});
