import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("PWA shell: manifest, icons, service worker, install section", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.name, "Bento Box");
  assert.equal(manifest.display, "standalone");
  for (const icon of ["icon-192.png", "icon-512.png", "maskable-512.png",
    "apple-touch-icon.png", "favicon-32.png", "favicon.ico"]) {
    assert.ok(existsSync(new URL(icon, root)), icon + " exists");
  }
  const sw = read("sw.js");
  assert.match(sw, /skipWaiting/); assert.match(sw, /clients\.claim/);
  assert.match(sw, /bento-box-20261224-bb00001/);
  const html = read("index.html");
  assert.match(html, /Install on your phone/);
  assert.match(html, /How it works/);
  assert.match(html, /How to play/);
  assert.match(html, /20261224-bb00001/);
});

test("drag wiring: window move/up, ghost, tap-tap kept, persistent cells", () => {
  const app = read("src/app.js");
  assert.match(app, /window\.addEventListener\("pointermove"/);
  assert.match(app, /window\.addEventListener\("pointerup"/);
  assert.match(app, /className = "ghost"/);
  assert.match(app, /cellFromPoint/);
  assert.match(app, /boardEl\.addEventListener\("pointerdown"/); // tap-tap
  assert.doesNotMatch(app, /boardEl\.innerHTML = ""/);          // cells never rebuilt
  assert.match(app, /previewScore/);                            // +score previews
  assert.match(app, /explainPlacement/);                        // why popup/message
});
