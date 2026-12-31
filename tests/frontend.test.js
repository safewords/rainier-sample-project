// The frontend's tests: `npm test`. Node's own runner, so nothing to install.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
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
    const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
    const [red, green, blue] = full.match(/[0-9a-f]{2}/gi).map((part) => {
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
  assert.equal(contrast("#fff", "#000000").toFixed(1), "21.0");
  const [, colour] = css.match(/\ba \{\s*color: (#[0-9a-f]+);/);
  assert.ok(contrast(colour, "#ffffff") >= 4.5, `${colour} is ${contrast(colour, "#ffffff").toFixed(2)} to 1`);
});

test("the layout has what a screen reader starts from", () => {
  for (const part of ['<html lang="en">', "<title>@yield('title')</title>", 'content="width=device-width, initial-scale=1"', "<main>", "<h1>"]) {
    assert.ok(layout.includes(part), part);
  }
});

test("public/hot has the dev server's address while it runs", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "rainier-sample-"));
  mkdirSync(join(folder, "public"));
  t.mock.method(process, "cwd", () => folder);
  const { default: config } = await import("../vite.config.js");
  const hot = join(folder, "public/hot");

  const handlers = {};
  t.mock.method(process, "on", (event, handler) => (handlers[event] = handler));
  const exit = t.mock.method(process, "exit", () => {});

  const start = (address, family, https) => {
    let listening;
    config.plugins[0].configureServer({
      httpServer: { once: (_, handler) => (listening = handler), address: () => ({ address, family, port: 5173 }) },
      config: { server: { https } },
    });
    listening();
    return readFileSync(hot, "utf8");
  };

  assert.equal(start("127.0.0.1", "IPv4"), "http://localhost:5173");
  assert.equal(start("::", "IPv6"), "http://localhost:5173");
  assert.equal(start("192.0.2.7", "IPv4", {}), "https://192.0.2.7:5173");
  assert.equal(start("2001:db8::7", "IPv6"), "http://[2001:db8::7]:5173");

  handlers.SIGINT();
  assert.equal(existsSync(hot), false);
  assert.equal(exit.mock.callCount(), 1);
  handlers.exit();
});

test("a server that only handles requests writes nothing", async () => {
  const { default: config } = await import("../vite.config.js");
  assert.doesNotThrow(() => config.plugins[0].configureServer({ httpServer: null }));
});

test("the build does not copy public/ into public/build", async () => {
  const { default: config } = await import("../vite.config.js");
  assert.equal(config.publicDir, false);
});
