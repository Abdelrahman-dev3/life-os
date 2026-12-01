import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = resolve(process.cwd(), "client/public");

describe("LIFE OS PWA configuration", () => {
  it("declares an installable RTL manifest with a branded icon", async () => {
    const manifest = JSON.parse(await readFile(resolve(publicDir, "manifest.webmanifest"), "utf8"));
    expect(manifest.start_url).toBe("/app");
    expect(manifest.display).toBe("standalone");
    expect(manifest.dir).toBe("rtl");
    expect(manifest.icons[0]?.src).toContain("life-os-pwa-icon");
  });

  it("keeps API calls out of service-worker runtime caching and provides an offline fallback", async () => {
    const worker = await readFile(resolve(publicDir, "service-worker.js"), "utf8");
    expect(worker).toContain('url.pathname.startsWith("/api/")');
    expect(worker).toContain('caches.match("/offline.html")');
  });
});
