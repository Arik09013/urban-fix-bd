import { chromium } from '@playwright/test';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const HTML_FILE = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide", "Urban_Fix_BD_Quick_Guide.html");
const PREVIEW_DIR = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide", "previews");

import fs from 'fs';
if (!fs.existsSync(PREVIEW_DIR)) fs.mkdirSync(PREVIEW_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 1697 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();

  console.log("Loading HTML from:", HTML_FILE);
  await page.goto(`file://${HTML_FILE}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  const pages = await page.$$('.page');
  console.log(`Found ${pages.length} page elements.`);

  for (let i = 0; i < pages.length; i++) {
    const previewPath = path.join(PREVIEW_DIR, `page_${i + 1}.png`);
    await pages[i].screenshot({ path: previewPath });
    console.log(`Saved preview of Page ${i + 1} to: ${previewPath}`);
  }

  await browser.close();
}

main().catch(err => {
  console.error("Verification error:", err);
  process.exit(1);
});
