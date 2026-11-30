/* eslint-disable no-console */
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const EDGE =
  process.env.EDGE_PATH ||
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = process.env.SHOT_URL || "http://localhost:5173";
const OUT =
  process.env.QA_OUT ||
  "C:\\Users\\aliya\\AppData\\Local\\Temp\\opencode\\herocard-qa";

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
});

const errors = [];
const results = [];
const check = (name, cond, detail = "") => {
  results.push(!!cond);
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

function track(page) {
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`[console] ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
  page.on("requestfailed", (r) => {
    const u = r.url();
    if (!u.includes("favicon")) {
      errors.push(`[requestfailed] ${u} — ${r.failure()?.errorText}`);
    }
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const LABEL_COLORS = {
  ship: "rgb(95, 221, 107)",
  design: "rgb(255, 154, 69)",
  build: "rgb(165, 163, 246)",
};

// ---------- 1. Desktop 1440: structure, chrome, cycle, motion, reveal ----------
{
  const page = await browser.newPage();
  track(page);
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await page.waitForSelector("#hero-card", { timeout: 15000 });
  await sleep(6500); // preloader + reveal (delay 1.5 + 0.9)

  const struct = await page.evaluate(() => {
    const card = document.querySelector("#hero-card");
    const cta = document.querySelector("#hero .hero-cta");
    const marquee = document.querySelector(".hero-marquee");
    const order = document.compareDocumentPosition(cta);
    const order2 = card.compareDocumentPosition(marquee);
    const cs = getComputedStyle(card);
    const l2 = document.querySelector(".hero-card-l2");
    const desc = document.querySelector(".hero-card-desc");
    const dcs = getComputedStyle(desc);
    const range = document.createRange();
    range.selectNodeContents(l2);
    const label = document.querySelector(".hero-card-label--ship");
    const lcs = getComputedStyle(label);
    const r = card.getBoundingClientRect();
    return {
      inHero: !!document.querySelector("#hero #hero-card"),
      ctaBeforeCard: !!(order & Node.DOCUMENT_POSITION_FOLLOWING),
      cardBeforeMarquee: !!(order2 & Node.DOCUMENT_POSITION_FOLLOWING),
      radius: parseFloat(cs.borderTopLeftRadius),
      w: Math.round(r.width),
      opacity: cs.opacity,
      l2Text: l2.textContent.trim(),
      l2Lines: range.getClientRects().length,
      l2Font: getComputedStyle(l2).fontFamily,
      descText: desc.textContent.replace(/\s+/g, " ").trim(),
      descItalic: dcs.fontStyle === "italic",
      descSerif: /georgia|serif/i.test(dcs.fontFamily),
      descColor: dcs.color,
      shipBg: lcs.backgroundColor,
      shipBorder: `${lcs.borderTopWidth} ${lcs.borderTopStyle} ${lcs.borderTopColor}`,
      shipShadow: lcs.boxShadow,
      shipTransform: lcs.transform,
      hiddenBefore: document.querySelector("#hero .hero-pill").getAttribute("style"),
    };
  });

  check(
    "desktop: card present inside #hero, after CTA, before marquee",
    struct.inHero && struct.ctaBeforeCard && struct.cardBeforeMarquee
  );
  check(
    "desktop: rounded card radius >= 40px",
    struct.radius >= 40,
    `${struct.radius}px`
  );
  check(
    "desktop: card width = min(1500px, 80vw)",
    Math.abs(struct.w - 1152) <= 2,
    `${struct.w}px`
  );
  check("desktop: card revealed (opacity 1)", struct.opacity === "1");
  check(
    "desktop: line 2 exact copy",
    struct.l2Text === "Ideas into intuitive experiences",
    JSON.stringify(struct.l2Text)
  );
  check("desktop: line 2 single line", struct.l2Lines === 1, `${struct.l2Lines}`);
  check(
    "desktop: description exact copy + italic serif",
    struct.descText.startsWith("UI/UX Designer creating clean") &&
      struct.descText.endsWith("simple and meaningful ways.") &&
      struct.descItalic &&
      struct.descSerif
  );
  check(
    "desktop: Ship label — green bg, black border, hard shadow, tilted",
    struct.shipBg === LABEL_COLORS.ship &&
      struct.shipBorder === "3px solid rgb(16, 16, 18)" &&
      struct.shipShadow !== "none" &&
      struct.shipShadow.includes("rgb(0, 0, 0)") &&
      struct.shipTransform !== "none",
    `${struct.shipBg} | ${struct.shipBorder} | shadow=${struct.shipShadow.slice(0, 40)}`
  );

  // word cycle: sample every 550ms for 4s, expect all three words visible
  const seen = new Set();
  const bgSeen = new Set();
  for (let i = 0; i < 8; i++) {
    const s = await page.evaluate(() => {
      const labels = [...document.querySelectorAll(".hero-card-label")];
      const vis = labels.find(
        (l) => parseFloat(getComputedStyle(l).opacity) > 0.6
      );
      return vis
        ? { t: vis.textContent, bg: getComputedStyle(vis).backgroundColor }
        : null;
    });
    if (s) {
      seen.add(s.t);
      bgSeen.add(`${s.t}:${s.bg}`);
    }
    await sleep(550);
  }
  check(
    "desktop: word cycle shows Ship, Design, Build",
    seen.has("Ship") && seen.has("Design") && seen.has("Build"),
    [...seen].join(",")
  );
  check(
    "desktop: each label uses its palette color",
    bgSeen.has(`Ship:${LABEL_COLORS.ship}`) &&
      bgSeen.has(`Design:${LABEL_COLORS.design}`) &&
      bgSeen.has(`Build:${LABEL_COLORS.build}`),
    [...bgSeen].join(" | ")
  );

  // gradient motion: blob transforms change over 800ms
  const g1 = await page.evaluate(() =>
    getComputedStyle(document.querySelector(".hero-card-blob--peach")).transform
  );
  await sleep(800);
  const g2 = await page.evaluate(() =>
    getComputedStyle(document.querySelector(".hero-card-blob--peach")).transform
  );
  check("desktop: gradient blobs animate continuously", g1 !== g2, `${g1.slice(0, 32)} → ${g2.slice(0, 32)}`);

  // stacked slot: all three labels share one grid cell (no layout jump)
  const slot = await page.evaluate(() => {
    const labels = [
      ...document.querySelectorAll("#hero-card .hero-card-label"),
    ];
    const rects = labels.map((l) => l.getBoundingClientRect());
    const slotR = document
      .querySelector(".hero-card-slot")
      .getBoundingClientRect();
    return {
      count: labels.length,
      allInside: rects.every(
        (r) =>
          r.left >= slotR.left - 8 && r.right <= slotR.right + 8
      ),
    };
  });
  check(
    "desktop: three labels stacked in one slot",
    slot.count === 3 && slot.allInside,
    JSON.stringify(slot)
  );

  const card = await page.$("#hero-card");
  await card.screenshot({ path: `${OUT}/card-desktop.png` });
  await page.screenshot({ path: `${OUT}/hero-desktop.png` });
  await page.close();
}

// ---------- 2. Mobile 390: overflow, scroll reveal, cycle ----------
{
  const page = await browser.newPage();
  track(page);
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await page.waitForSelector("#hero-card", { timeout: 15000 });
  await sleep(4500);

  const before = await page.evaluate(() => ({
    overflow:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    opacity: getComputedStyle(document.querySelector("#hero-card")).opacity,
    w: Math.round(document.querySelector("#hero-card").getBoundingClientRect().width),
    l2Right: Math.round(
      document.querySelector(".hero-card-l2").getBoundingClientRect().right
    ),
    cardRight: Math.round(
      document.querySelector("#hero-card").getBoundingClientRect().right
    ),
  }));
  check(
    "mobile: no horizontal page overflow",
    before.overflow === 0,
    `overflow=${before.overflow}`
  );
  check(
    "mobile: card width <= 92vw",
    before.w <= Math.round(390 * 0.92) + 1,
    `${before.w}px`
  );
  check(
    "mobile: text stays inside card",
    before.l2Right <= before.cardRight,
    `l2Right=${before.l2Right} cardRight=${before.cardRight}`
  );

  // scroll reveal: card below fold at load (opacity 0), reveals on scroll
  await page.evaluate(() =>
    document.querySelector("#hero-card").scrollIntoView({ block: "center" })
  );
  await sleep(1800);
  const after = await page.evaluate(() => ({
    opacity: getComputedStyle(document.querySelector("#hero-card")).opacity,
    line2: document.querySelector(".hero-card-l2").textContent.trim(),
    visibleWord: [...document.querySelectorAll(".hero-card-label")].some(
      (l) => parseFloat(getComputedStyle(l).opacity) > 0.6
    ),
  }));
  check(
    "mobile: card scroll-reveals into view (opacity 1)",
    after.opacity === "1",
    `opacity=${after.opacity}`
  );
  check(
    "mobile: line 2 copy intact after wrap",
    after.line2 === "Ideas into intuitive experiences"
  );
  check("mobile: a word label is visible", after.visibleWord);

  const card = await page.$("#hero-card");
  await card.screenshot({ path: `${OUT}/card-mobile.png` });
  await page.close();
}

// ---------- 3. Reduced motion: static, fully visible ----------
{
  const page = await browser.newPage();
  track(page);
  await page.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  await page.waitForSelector("#hero-card", { timeout: 15000 });
  await sleep(1500);

  const rm = await page.evaluate(() => {
    const card = document.querySelector("#hero-card");
    const ship = document.querySelector(".hero-card-label--ship");
    const design = document.querySelector(".hero-card-label--design");
    const build = document.querySelector(".hero-card-label--build");
    const blob = document.querySelector(".hero-card-blob--peach");
    return {
      cardOpacity: getComputedStyle(card).opacity,
      ship: getComputedStyle(ship).opacity,
      design: getComputedStyle(design).opacity,
      build: getComputedStyle(build).opacity,
      blobAnim: getComputedStyle(blob).animationName,
      pill: getComputedStyle(document.querySelector(".hero-pill")).opacity,
    };
  });
  check(
    "reduced motion: card + content fully visible",
    rm.cardOpacity === "1" && rm.pill === "1"
  );
  check(
    "reduced motion: static Ship label only",
    rm.ship === "1" && rm.design === "0" && rm.build === "0",
    JSON.stringify({ ship: rm.ship, design: rm.design, build: rm.build })
  );
  check(
    "reduced motion: gradient animation disabled",
    rm.blobAnim === "none",
    `animation=${rm.blobAnim}`
  );

  await page.close();
}

await browser.close();

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
if (errors.length) {
  console.log("\nConsole/page errors:");
  for (const e of errors) console.log("  " + e);
} else {
  console.log("No console/page/request errors.");
}
console.log(`Screenshots: ${OUT}`);
process.exit(failed || errors.length ? 1 : 0);
