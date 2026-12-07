import { chromium } from '@playwright/test';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide", "images");

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 200) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`Timeout waiting for server at ${url}`);
}

async function main() {
  const preview = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: path.resolve("."),
    shell: true,
    stdio: 'ignore'
  });

  try {
    await waitForServer('http://127.0.0.1:4173');
    const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const trackBtn = page.getByRole('button', { name: /Track|Track a Report/i }).first();
    await trackBtn.click();
    await page.waitForTimeout(600);

    const seePublicBtn = page.getByRole('button', { name: /See public report|View Verified Demo/i }).first();
    if (await seePublicBtn.isVisible()) {
      await seePublicBtn.click();
      await page.waitForTimeout(1200);
    }

    // Scroll to interactive slider
    const slider = page.locator('[data-testid="interactive-before-after"]').first();
    if (await slider.isVisible()) {
      await slider.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      const sliderPath = path.join(OUTPUT_DIR, '03_before_after_slider.png');
      await slider.screenshot({ path: sliderPath });
      console.log("Captured slider element:", sliderPath);

      // Also capture the full resolution card
      const resolutionCard = page.locator('text=RESOLUTION & EVIDENCE').locator('xpath=ancestor::div[contains(@class, "rounded")]').first();
      if (await resolutionCard.isVisible()) {
        const resCardPath = path.join(OUTPUT_DIR, '03_resolution_card.png');
        await resolutionCard.screenshot({ path: resCardPath });
        console.log("Captured resolution card:", resCardPath);
      }
    }

    await browser.close();
  } finally {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', preview.pid, '/f', '/t'], { shell: true });
    } else {
      preview.kill('SIGTERM');
    }
  }
}

main().catch(console.error);
