/**
 * QA: מרווח בין תוכן מעל לפריים קונקט — work-animation-studies (מקור) מול work-3d-modeling-rigging (מטרה ~50px יציב).
 * הרצה: npm install && npx playwright install chromium && node connect-qa.mjs
 */
import { chromium } from "playwright";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..", "pages").replace(/\\/g, "/");

const work5 = `file:///${root}/animation-studies.html`;
const work6 = `file:///${root}/3d-modeling-rigging.html`;

const zoomLevels = [0.75, 1, 1.25];
const viewport = { width: 1280, height: 900 };

async function measure(page, selectors) {
  return page.evaluate((sel) => {
    const a = document.querySelector(sel.a);
    const b = document.querySelector(sel.b);
    if (!a || !b) return { error: "missing element", a: !!a, b: !!b };
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    const gapPx = Math.round(rb.top - ra.bottom);
    return { gapPx, aBottom: ra.bottom, bTop: rb.top };
  }, selectors);
}

async function main() {
  const browser = await chromium.launch();
  const results = [];

  for (const zoom of zoomLevels) {
    const page = await browser.newPage();
    await page.setViewportSize(viewport);

    await page.goto(work5, { waitUntil: "networkidle", timeout: 90000 });
    await page.evaluate((z) => {
      document.documentElement.style.zoom = String(z);
    }, zoom);
    await page.waitForTimeout(1200);
    await page.evaluate(() =>
      document.querySelector(".work-animation-studies-connect-wrap")?.scrollIntoView({ block: "end" })
    );
    await page.waitForTimeout(400);

    const w5 = await measure(page, {
      a: ".work-animation-studies-row--stack .work-animation-studies-video-slot",
      b: ".work-animation-studies-connect-wrap .home-contact-frame",
    });

    await page.goto(work6, { waitUntil: "networkidle", timeout: 90000 });
    await page.evaluate((z) => {
      document.documentElement.style.zoom = String(z);
    }, zoom);
    await page.waitForTimeout(1200);
    await page.evaluate(() =>
      document.querySelector(".work-3d-modeling-rigging-connect-wrap")?.scrollIntoView({ block: "end" })
    );
    await page.waitForTimeout(400);

    const w6 = await measure(page, {
      a: ".work-3d-modeling-rigging-mint-frame__slot--secondary .work-3d-modeling-rigging-video-slot",
      b: ".work-3d-modeling-rigging-connect-wrap .home-contact-frame",
    });

    results.push({ zoom, work5: w5, work6: w6 });
    await page.close();
  }

  await browser.close();

  console.log("Connect gap QA (px): bottom(video block) → top(contact frame)\n");
  for (const r of results) {
    console.log(`zoom=${r.zoom}`);
    console.log("  work-animation-studies:", r.work5);
    console.log("  work-3d-modeling-rigging:", r.work6);
    if (r.work6.gapPx !== undefined && r.work6.gapPx >= 45 && r.work6.gapPx <= 58) {
      console.log("  work-3d-modeling-rigging: ~50px band OK (45–58)\n");
    } else {
      console.log("  work-3d-modeling-rigging: check gap (target ~50px)\n");
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
