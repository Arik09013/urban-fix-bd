import { chromium } from '@playwright/test';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide", "images");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 200 || res.status === 304) return true;
    } catch (e) {
      // wait a bit
    }
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`Timeout waiting for server at ${url}`);
}

async function main() {
  console.log("Starting preview web server...");
  const preview = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: path.resolve("."),
    shell: true,
    stdio: 'ignore'
  });

  try {
    console.log("Waiting for preview server on http://127.0.0.1:4173 ...");
    await waitForServer('http://127.0.0.1:4173');
    console.log("Preview server is up!");

    console.log("Launching Headless Chrome...");
    const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2, // 2x retina crispness
    });
    const page = await context.newPage();

    // 1. Landing Hero
    console.log("Navigating to landing page...");
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    // Screenshot 1: Landing Page Hero & 3-Step Process Cards
    const heroPath = path.join(OUTPUT_DIR, '01_landing_hero.png');
    await page.screenshot({ path: heroPath, fullPage: false });
    console.log("Captured:", heroPath);

    // 2. Report Issue Page
    console.log("Navigating to Report Issue page...");
    const reportBtn = page.getByRole('button', { name: /Report|Report Issue/i }).first();
    if (await reportBtn.isVisible()) {
      await reportBtn.click();
      await page.waitForTimeout(1000);
      const reportPath = path.join(OUTPUT_DIR, '02_report_intake.png');
      await page.screenshot({ path: reportPath, fullPage: false });
      console.log("Captured:", reportPath);
    }

    // 3. Track a Report & Before/After Slider
    console.log("Navigating to Track a Report page...");
    const trackBtn = page.getByRole('button', { name: /Track|Track a Report/i }).first();
    if (await trackBtn.isVisible()) {
      await trackBtn.click();
      await page.waitForTimeout(800);

      // Click "See public report" or demo report if visible
      const seePublicBtn = page.getByRole('button', { name: /See public report|View Verified Demo/i }).first();
      if (await seePublicBtn.isVisible()) {
        await seePublicBtn.click();
        await page.waitForTimeout(1200);
      }

      const trackPath = path.join(OUTPUT_DIR, '03_track_resolution.png');
      await page.screenshot({ path: trackPath, fullPage: false });
      console.log("Captured:", trackPath);
    }

    // 4. Map View
    console.log("Navigating to Map page...");
    const mapBtn = page.getByRole('button', { name: /Map|Incident Map/i }).first();
    if (await mapBtn.isVisible()) {
      await mapBtn.click();
      await page.waitForTimeout(1500); // Wait for Leaflet tiles to load
      const mapPath = path.join(OUTPUT_DIR, '04_public_map.png');
      await page.screenshot({ path: mapPath, fullPage: false });
      console.log("Captured:", mapPath);
    }

    await browser.close();
    console.log("All screenshots captured successfully!");
  } finally {
    console.log("Shutting down preview server...");
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', preview.pid, '/f', '/t'], { shell: true });
    } else {
      preview.kill('SIGTERM');
    }
  }
}

main().catch(err => {
  console.error("Error capturing screenshots:", err);
  process.exit(1);
});
