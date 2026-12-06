import { createHash } from "node:crypto";
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises";
import { relative, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const output = new URL("../dist/web/", import.meta.url);
const base = (process.env.EXPO_BASE_URL || "").replace(/\/$/, "");
const icon = "routine-icon.png";

await copyFile(
  new URL(`../assets/${icon}`, import.meta.url),
  new URL(icon, output),
);
await copyFile(
  new URL("../assets/reminder-chime.wav", import.meta.url),
  new URL("reminder-chime.wav", output),
);
await copyFile(
  require.resolve("sql.js/dist/sql-wasm-browser.wasm"),
  new URL("sql-wasm-browser.wasm", output),
);
await writeFile(
  new URL("manifest.webmanifest", output),
  JSON.stringify(
    {
      id: "./",
      name: "Routine",
      short_name: "Routine",
      start_url: "./",
      scope: "./",
      display: "standalone",
      background_color: "#FBF8F1",
      theme_color: "#FBF8F1",
      icons: [{ src: icon, sizes: "512x512", type: "image/png" }],
    },
    null,
    2,
  ),
);

const index = new URL("index.html", output);
const html = (await readFile(index, "utf8")).replace(
  "</head>",
  `
    <meta name="theme-color" content="#FBF8F1" />
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}/${icon}" />
    <script>
      if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
          navigator.serviceWorker.register("${base}/sw.js", { updateViaCache: "none" })
            .then((registration) => registration.update())
            .catch(() => {});
        });
      }
    </script>
  </head>`,
);
await writeFile(index, html);
await writeFile(new URL("404.html", output), html);
await writeFile(new URL(".nojekyll", output), "");

const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(
    (file) =>
      file.isFile() && ![".nojekyll", "404.html", "sw.js"].includes(file.name),
  )
  .map(({ parentPath, name }) =>
    relative(fileURLToPath(output), join(parentPath, name)),
  )
  .sort();
const hash = createHash("sha256");
for (const file of files) hash.update(await readFile(new URL(file, output)));
const prefix = `routine:${base || "/"}:`;
const cache = prefix + hash.digest("hex").slice(0, 16);

await writeFile(
  new URL("sw.js", output),
  `
const prefix = ${JSON.stringify(prefix)};
const cacheName = ${JSON.stringify(cache)};
const files = ${JSON.stringify(files.map((file) => base + "/" + file))};
const shell = ${JSON.stringify(base + "/index.html")};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(files.map((url) => new Request(url, { cache: "reload" }))).then(() => self.skipWaiting())
  ));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (request.mode === "navigate") {
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response.ok) return response;
      } catch {
        // The installed app can still open with its precached shell offline.
      }
      return (await cache.match(shell)) || Response.error();
    }
    return (await cache.match(request)) || fetch(request);
  })());
});
`,
);
