// Screenshots of the main screens for the AI persona test, in both languages.
// Needs the app running against the mock AI (see scripts/screens/README.md).
//   node scripts/screens/capture.mjs http://localhost:3100
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

// Playwright may be installed globally rather than in this project.
const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require(path.join(execSync("npm root -g").toString().trim(), "playwright")); }
const { chromium } = pw;

const BASE = process.argv[2] ?? "http://localhost:3100";
// OUT=dir SCALE=2 for sharper pictures (e.g. for slides); the persona test uses the defaults.
const OUT = process.env.OUT ?? path.join("eval", "screens");
const SCALE = Number(process.env.SCALE ?? 1);
const L = {
  ko: { lang: "한국어", login: "입장하기", fieldsDone: "선택 완료", field: "가정주부", skip: "건너뛰기", record: "답변 시작하기", stop: "녹음 중지", confirm: "이대로 회고록 만들기", read: "읽어보기", id: "4821" },
  ja: { lang: "日本語", login: "入室する", fieldsDone: "選んで次へ", field: "自営業", skip: "スキップ", record: "回答を始める", stop: "録音を止める", confirm: "この内容で回顧録を作る", read: "読む", id: "4822" },
};

const browser = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});

for (const [code, t] of Object.entries(L)) {
  const dir = path.join(OUT, code);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SCALE, permissions: ["microphone"], locale: code === "ja" ? "ja-JP" : "ko-KR" });
  // Hide the Next.js dev badge.
  await ctx.addInitScript(() => {
    const css = document.createElement("style");
    css.textContent = "nextjs-portal{display:none!important}";
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(css));
  });
  const page = await ctx.newPage();
  const shot = (name) => page.screenshot({ path: path.join(dir, name) });

  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name: t.lang }).click();
  await page.waitForTimeout(400);
  await shot("1-login.png");

  await page.locator('input[inputmode="numeric"]').fill(t.id);
  await page.getByRole("button", { name: t.login }).click();
  await page.waitForURL(/fields|\/$/);
  if (page.url().includes("/fields")) {
    await page.getByRole("radio", { name: new RegExp(t.field) }).first().click();
    await page.getByRole("button", { name: t.fieldsDone }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/fields"));
  }
  const skip = page.locator("div.fixed.inset-0").getByRole("button", { name: t.skip }).first();
  if (await skip.waitFor({ timeout: 10000 }).then(() => true, () => false)) await skip.click();
  await page.waitForTimeout(800);
  await shot("2-question.png");

  await page.getByRole("button", { name: t.record }).first().click();
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: t.stop }).first().click();
  await page.getByRole("button", { name: t.confirm }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(1200); // the panel scrolls itself into view
  await shot("3-review.png");

  await page.getByRole("button", { name: t.confirm }).click();
  await page.waitForTimeout(6000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await shot("4-done.png");

  await page.getByRole("button", { name: t.read }).first().click().catch(() => page.getByRole("link", { name: t.read }).first().click());
  await page.waitForTimeout(2000);
  await shot("5-chapter.png");

  await page.goto(`${BASE}/archive`);
  await page.waitForTimeout(1200);
  await shot("6-archive.png");
  await ctx.close();
}
await browser.close();
console.log("saved eval/screens/{ko,ja}");
