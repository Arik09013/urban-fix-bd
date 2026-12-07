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

    // Mock AI analysis response
    await page.route('**/api/complaints/analyze', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          category: 'Road Infrastructure',
          severity: 'High',
          confidence: 0.94,
          safety_flag: true,
          multi_issue_detected: false,
          is_civic_issue: true,
          reasoning: 'Severe asphalt crater with hazardous depth on major transit artery.',
          citizen_response: 'Actionable civic issue detected. Priority dispatch recommended.',
          token: 'demo-signed-hmac-preview-token',
        })
      });
    });

    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    const reportBtn = page.getByRole('button', { name: /Report|Report Issue/i }).first();
    await reportBtn.click();
    await page.waitForTimeout(600);

    // Create a dummy image buffer
    const testImagePath = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide", "images", "01_landing_hero.png");
    
    // Set file on input
    const fileInput = page.locator('input[type="file"]');
    if (await fileInput.count() > 0) {
      await fileInput.setInputFiles(testImagePath);
      await page.waitForTimeout(1500); // wait for AI preview to render

      const aiPreview = path.join(OUTPUT_DIR, '02_ai_triage_preview.png');
      await page.screenshot({ path: aiPreview });
      console.log("Captured AI triage preview:", aiPreview);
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
