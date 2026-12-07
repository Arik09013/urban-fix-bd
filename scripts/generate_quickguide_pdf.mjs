import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_DIR = path.resolve("..", "output", "Urban_Fix_BD_Quick_Guide");
const IMAGES_DIR = path.join(BASE_DIR, "images");
const HTML_OUTPUT_PATH = path.join(BASE_DIR, "Urban_Fix_BD_Quick_Guide.html");
const PDF_OUTPUT_PATH = path.join(BASE_DIR, "Urban_Fix_BD_Quick_Guide.pdf");

// Helper to encode image as base64 data URI for zero-latency, 100% reliable rendering
function getBase64Image(filename) {
  const filePath = path.join(IMAGES_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn("File not found:", filePath);
    return "";
  }
  const ext = path.extname(filename).toLowerCase();
  let mime = 'image/png';
  if (ext === '.svg') mime = 'image/svg+xml';
  else if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';
  const data = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${data}`;
}

const logoBase64 = getBase64Image("urbanfix-logo-512.png");
const heroImg = getBase64Image("01_landing_hero.png");
const intakeCardImg = getBase64Image("02_ai_intake_card.png");
const evidenceSliderImg = getBase64Image("03_evidence_and_slider.png");

const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Urban Fix BD — Quick Product Guide</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

  @page {
    size: A4 portrait;
    margin: 0;
  }

  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0F172A;
    background: #E2E8F0;
    line-height: 1.42;
    font-size: 8.7pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Fixed A4 Page Container */
  .page {
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    page-break-after: always;
    page-break-inside: avoid;
    position: relative;
    overflow: hidden;
    padding: 12mm 15mm 10mm 15mm;
    background: #FFFFFF;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    margin: 0 auto;
  }

  .page:last-child {
    page-break-after: auto;
  }

  /* Top Navigation / Header */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1.5px solid #E2E8F0;
    padding-bottom: 6px;
    margin-bottom: 9px;
  }

  .brand-group {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .brand-logo {
    width: 27px;
    height: 27px;
    border-radius: 6px;
    object-fit: contain;
  }

  .brand-text h1 {
    font-size: 13pt;
    font-weight: 800;
    color: #0C1322;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  .brand-text p {
    font-size: 7pt;
    font-weight: 600;
    color: #059669;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .header-badges {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .badge {
    font-size: 6.5pt;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .badge-emerald {
    background: #ECFDF5;
    color: #047857;
    border: 1px solid #A7F3D0;
  }

  .badge-slate {
    background: #F1F5F9;
    color: #475569;
    border: 1px solid #CBD5E1;
  }

  /* Footer */
  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #E2E8F0;
    padding-top: 6px;
    margin-top: 7px;
    font-size: 7pt;
    color: #64748B;
  }

  .footer-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .footer-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #059669;
  }

  .page-number {
    font-weight: 700;
    color: #0F172A;
    background: #F1F5F9;
    padding: 2px 7px;
    border-radius: 6px;
    font-family: 'JetBrains Mono', monospace;
  }

  /* Main Body Content */
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  /* Typography Utilities */
  .section-tag {
    font-size: 7pt;
    font-weight: 700;
    color: #059669;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 2px;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .main-heading {
    font-size: 15.5pt;
    font-weight: 800;
    color: #0C1322;
    letter-spacing: -0.03em;
    line-height: 1.15;
    margin-bottom: 3px;
  }

  .sub-heading {
    font-size: 9pt;
    font-weight: 500;
    color: #475569;
    line-height: 1.35;
    margin-bottom: 8px;
  }

  /* Cards & Grids */
  .card {
    background: #FFFFFF;
    border: 1px solid #E2E8F0;
    border-radius: 9px;
    padding: 9px 12px;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }

  .card-highlight {
    background: linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 100%);
    border: 1.5px solid #86EFAC;
    padding: 9px 13px;
    border-radius: 9px;
  }

  .card-navy {
    background: linear-gradient(135deg, #070F1E 0%, #0F172A 100%);
    color: #FFFFFF;
    border: 1px solid #1E293B;
    border-radius: 9px;
    padding: 11px 14px;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
  }

  /* List Items */
  .feature-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .feature-item {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    font-size: 8pt;
    color: #334155;
    line-height: 1.3;
  }

  .bullet-icon {
    font-size: 8.5pt;
    line-height: 1;
    flex-shrink: 0;
    margin-top: 1px;
  }

  /* Image Containers */
  .screenshot-container {
    border: 1px solid #CBD5E1;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.07);
    background: #F8FAFC;
    text-align: center;
  }

  .screenshot-img {
    width: 100%;
    display: block;
    object-fit: cover;
  }

  .screenshot-caption {
    font-size: 6.8pt;
    font-weight: 600;
    color: #64748B;
    background: #F1F5F9;
    padding: 3px 8px;
    border-top: 1px solid #E2E8F0;
    text-align: left;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  /* Step Number Badge */
  .step-num {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #059669;
    color: #FFFFFF;
    font-size: 7.5pt;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 5px;
  }

  .step-card {
    background: #F8FAFC;
    border: 1px solid #E2E8F0;
    border-radius: 8px;
    padding: 8px 8px;
    display: flex;
    flex-direction: column;
  }

  .step-title {
    font-size: 8.8pt;
    font-weight: 700;
    color: #0F172A;
    margin-bottom: 2px;
  }

  .step-desc {
    font-size: 7.3pt;
    color: #64748B;
    line-height: 1.25;
  }

  /* Mini Pill */
  .pill {
    display: inline-block;
    font-size: 6.5pt;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    background: #E2E8F0;
    color: #334155;
  }

  .pill-green {
    background: #DCFCE7;
    color: #15803D;
  }

  .pill-blue {
    background: #E0F2FE;
    color: #0369A1;
  }

  .pill-amber {
    background: #FEF3C7;
    color: #B45309;
  }
</style>
</head>
<body>

<!-- ========================================== -->
<!-- PAGE 1: INTRODUCTION                      -->
<!-- ========================================== -->
<div class="page" id="page-1">
  <div class="header">
    <div class="brand-group">
      <img src="${logoBase64}" alt="Logo" class="brand-logo" />
      <div class="brand-text">
        <h1>Urban Fix BD</h1>
        <p>Report Smarter. Resolve Better.</p>
      </div>
    </div>
    <div class="header-badges">
      <span class="badge badge-emerald">Civic Innovation</span>
      <span class="badge badge-slate">AI-Assisted</span>
      <span class="badge badge-slate">Bangladesh</span>
    </div>
  </div>

  <div class="content">
    <div>
      <div class="section-tag">Urban Problem & Solution</div>
      <h2 class="main-heading">Fixing Everyday Civic Problems with Just a Photo</h2>
      <p class="sub-heading">Urban Fix BD simplifies citizen complaint reporting across Bangladeshi cities using Artificial Intelligence, transparent tracking, and verified municipal resolution.</p>
    </div>

    <!-- Strong Mission Banner -->
    <div class="card-highlight">
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div>
          <div style="font-size: 7.2pt; font-weight: 800; color: #047857; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px;">Our Core Message</div>
          <div style="font-size: 11pt; font-weight: 800; color: #064E3B; line-height: 1.2;">
            “See a problem? Just take a picture. Let AI help with the rest.”
          </div>
        </div>
        <div style="font-size: 24pt; line-height: 1;">📸</div>
      </div>
    </div>

    <!-- The Dual Comparison Grid -->
    <div class="grid-2">
      <!-- Why Reporting Is Difficult Today -->
      <div class="card" style="border-left: 3px solid #EF4444; background: #FFFDFD;">
        <div style="font-size: 8.5pt; font-weight: 700; color: #991B1B; margin-bottom: 4px; display: flex; align-items: center; gap: 4px;">
          <span>⚠️</span> Why Reporting Is Frustrating Today
        </div>
        <ul class="feature-list">
          <li class="feature-item">
            <span class="bullet-icon">❌</span>
            <div><strong>Jurisdiction Confusion:</strong> Citizens don’t know whether to contact City Corp (CCC/DNCC), WASA, Power Board, or Highways.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">❌</span>
            <div><strong>Bureaucratic Red Tape:</strong> Filing complaints traditionally requires physical office visits or endless phone calls.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">❌</span>
            <div><strong>Black-Box Silence:</strong> Reports often disappear into queues without tracking, reference numbers, or status updates.</div>
          </li>
        </ul>
      </div>

      <!-- How Urban Fix BD Solves It -->
      <div class="card" style="border-left: 3px solid #059669; background: #FDFEFE;">
        <div style="font-size: 8.5pt; font-weight: 700; color: #065F46; margin-bottom: 4px; display: flex; align-items: center; gap: 4px;">
          <span>✨</span> How Urban Fix BD Makes It Easy
        </div>
        <ul class="feature-list">
          <li class="feature-item">
            <span class="bullet-icon">✅</span>
            <div><strong>Instant Photo Intake:</strong> Simply snap a photo—no technical jargon, paperwork, or legal phrasing required.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">✅</span>
            <div><strong>Automated AI Triage:</strong> AI identifies the category (roads, garbage, drainage) and evaluates urgent safety risks.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">✅</span>
            <div><strong>Transparent Tracking:</strong> Receive an immediate tracking ID to monitor municipal progress until fully resolved.</div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Civic Issues We Address -->
    <div class="card" style="background: #F8FAFC; padding: 7px 10px;">
      <div style="font-size: 7.2pt; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 4px;">Common Civic Issues Covered:</div>
      <div style="display: flex; gap: 6px; flex-wrap: wrap;">
        <span class="pill pill-green">🛣️ Broken Roads & Potholes</span>
        <span class="pill pill-amber">🗑️ Overflowing Waste Bins</span>
        <span class="pill pill-blue">🌊 Clogged Storm Drains</span>
        <span class="pill pill-green">🚰 Water Pipeline Leaks</span>
        <span class="pill pill-amber">🕳️ Open & Missing Manholes</span>
        <span class="pill pill-blue">💡 Malfunctioning Streetlights</span>
      </div>
    </div>

    <!-- Authentic Project Visual -->
    <div class="screenshot-container">
      <img src="${heroImg}" alt="Urban Fix BD Citizen Portal" class="screenshot-img" style="max-height: 108mm;" />
      <div class="screenshot-caption">
        <span><strong>Live Interface Preview:</strong> High-contrast citizen reporting portal with "Report. Track. Verify." workflow</span>
        <span style="color: #059669; font-weight: 700;">React 19 · Bilingual UI</span>
      </div>
    </div>
  </div>

  <div class="footer">
    <div class="footer-left">
      <span class="footer-dot"></span>
      <span><strong>Urban Fix BD</strong> — Quick Product Guide</span>
      <span>·</span>
      <span>Document UFIX-PUB-2026</span>
    </div>
    <div class="page-number">Page 1 of 4</div>
  </div>
</div>


<!-- ========================================== -->
<!-- PAGE 2: HOW IT WORKS                      -->
<!-- ========================================== -->
<div class="page" id="page-2">
  <div class="header">
    <div class="brand-group">
      <img src="${logoBase64}" alt="Logo" class="brand-logo" />
      <div class="brand-text">
        <h1>Urban Fix BD</h1>
        <p>Report Smarter. Resolve Better.</p>
      </div>
    </div>
    <div class="header-badges">
      <span class="badge badge-emerald">User Journey</span>
      <span class="badge badge-slate">Under 30 Seconds</span>
    </div>
  </div>

  <div class="content">
    <div>
      <div class="section-tag">Citizen Experience</div>
      <h2 class="main-heading">How It Works: 4 Simple Visual Steps</h2>
      <p class="sub-heading">Anyone can report a civic hazard in their neighborhood in less than 30 seconds. No technical knowledge required.</p>
    </div>

    <!-- 4 Visual Steps Grid -->
    <div class="grid-4">
      <div class="step-card" style="border-top: 3px solid #059669;">
        <div class="step-num">1</div>
        <div class="step-title">Capture 📸</div>
        <div class="step-desc">
          <strong>Spot an issue.</strong> Take a clear photo showing the civic problem on your street.
        </div>
        <div style="margin-top: 5px; font-size: 6.8pt; color: #047857; font-weight: 600;">No app install needed</div>
      </div>

      <div class="step-card" style="border-top: 3px solid #0284C7;">
        <div class="step-num" style="background: #0284C7;">2</div>
        <div class="step-title">Submit 📍</div>
        <div class="step-desc">
          <strong>Upload & locate.</strong> Upload photo and confirm your location or select your area.
        </div>
        <div style="margin-top: 5px; font-size: 6.8pt; color: #0369A1; font-weight: 600;">Approx. ~110m privacy</div>
      </div>

      <div class="step-card" style="border-top: 3px solid #7C3AED;">
        <div class="step-num" style="background: #7C3AED;">3</div>
        <div class="step-title">AI Analysis 🤖</div>
        <div class="step-desc">
          <strong>Smart triage.</strong> Gemini AI detects category, assesses severity, and checks risks.
        </div>
        <div style="margin-top: 5px; font-size: 6.8pt; color: #6D28D9; font-weight: 600;">Category & Severity</div>
      </div>

      <div class="step-card" style="border-top: 3px solid #EA580C;">
        <div class="step-num" style="background: #EA580C;">4</div>
        <div class="step-title">Track 🔍</div>
        <div class="step-desc">
          <strong>Instant Case ID.</strong> Follow progress as municipal crews acknowledge and repair.
        </div>
        <div style="margin-top: 5px; font-size: 6.8pt; color: #C2410C; font-weight: 600;">Unique Tracking ID</div>
      </div>
    </div>

    <!-- Visual Intake Flow Screenshot -->
    <div class="screenshot-container">
      <img src="${intakeCardImg}" alt="Report Intake and AI Preview Card" class="screenshot-img" style="max-height: 104mm; object-fit: contain; background: #FFFFFF;" />
      <div class="screenshot-caption">
        <span><strong>Live Intake & AI Preview:</strong> Automatic photo triage identifying issue type ("Road Infrastructure") and urgency level ("High")</span>
        <span style="color: #0284C7; font-weight: 700;">Google Gemini Multimodal</span>
      </div>
    </div>

    <!-- Step-by-Step Practical Guidance -->
    <div class="grid-2">
      <div class="card" style="background: #F8FAFC;">
        <div style="font-size: 8.2pt; font-weight: 700; color: #0F172A; margin-bottom: 3px;">
          💡 What Makes A Good Report?
        </div>
        <p style="font-size: 7.4pt; color: #475569; line-height: 1.35;">
          • A clear, well-lit photo showing both the defect and nearby street context.<br>
          • Accurate neighborhood name or street landmark.<br>
          • Optional short description (e.g. "Deep hole near school gate").
        </p>
      </div>

      <div class="card" style="background: #F0FDF4; border-color: #BBF7D0;">
        <div style="font-size: 8.2pt; font-weight: 700; color: #166534; margin-bottom: 3px;">
          🛡️ Citizen Privacy Guaranteed
        </div>
        <p style="font-size: 7.4pt; color: #15803D; line-height: 1.35;">
          • Phone numbers and personal IDs are automatically scrubbed.<br>
          • Public map coordinates are fuzzed (~110m) to protect residential privacy.<br>
          • You receive a private access token to track and confirm repairs.
        </p>
      </div>
    </div>

    <!-- Quick Stat Strip -->
    <div class="card-navy" style="padding: 7px 12px; display: flex; justify-content: space-between; align-items: center;">
      <span style="font-size: 8.2pt; font-weight: 600;">Average reporting time:</span>
      <span style="font-size: 11pt; font-weight: 800; color: #34D399; font-family: 'JetBrains Mono', monospace;">< 30 Seconds</span>
      <span style="font-size: 7.5pt; color: #94A3B8;">|</span>
      <span style="font-size: 8.2pt; font-weight: 600;">No App Download:</span>
      <span style="font-size: 8.2pt; font-weight: 700; color: #38BDF8;">Direct Mobile Web</span>
      <span style="font-size: 7.5pt; color: #94A3B8;">|</span>
      <span style="font-size: 8.2pt; font-weight: 600;">Bilingual:</span>
      <span style="font-size: 8.2pt; font-weight: 700; color: #FBBF24;">বাংলা & English</span>
    </div>
  </div>

  <div class="footer">
    <div class="footer-left">
      <span class="footer-dot"></span>
      <span><strong>Urban Fix BD</strong> — Quick Product Guide</span>
      <span>·</span>
      <span>Document UFIX-PUB-2026</span>
    </div>
    <div class="page-number">Page 2 of 4</div>
  </div>
</div>


<!-- ========================================== -->
<!-- PAGE 3: WHAT HAPPENS AFTER REPORTING      -->
<!-- ========================================== -->
<div class="page" id="page-3">
  <div class="header">
    <div class="brand-group">
      <img src="${logoBase64}" alt="Logo" class="brand-logo" />
      <div class="brand-text">
        <h1>Urban Fix BD</h1>
        <p>Report Smarter. Resolve Better.</p>
      </div>
    </div>
    <div class="header-badges">
      <span class="badge badge-emerald">Behind The Scenes</span>
      <span class="badge badge-slate">Accountability Loop</span>
    </div>
  </div>

  <div class="content">
    <div>
      <div class="section-tag">System Operations</div>
      <h2 class="main-heading">What Happens After Reporting?</h2>
      <p class="sub-heading">How Urban Fix BD coordinates a structured, transparent process from your photo to municipal action.</p>
    </div>

    <!-- Key Quote Banner -->
    <div class="card-highlight" style="padding: 6px 12px; margin-bottom: 5px;">
      <div style="font-size: 9.3pt; font-weight: 800; color: #065F46; text-align: center;">
        “You don’t need to understand the process behind the scenes. Just report the problem.”
      </div>
    </div>

    <!-- 4 Behind-the-Scenes Stages -->
    <div class="grid-2">
      <div class="card">
        <div style="font-size: 8.1pt; font-weight: 700; color: #0C1322; margin-bottom: 2px;">
          1. AI Image Analysis & Sanitization
        </div>
        <p style="font-size: 7.3pt; color: #475569; line-height: 1.28;">
          Our multimodal AI examines visual cues to recognize the defect, filter non-civic photos (e.g. selfies), and categorize it cleanly into road, drain, water, or waste.
        </p>
      </div>

      <div class="card">
        <div style="font-size: 8.1pt; font-weight: 700; color: #0C1322; margin-bottom: 2px;">
          2. Objective Priority Scoring (0–100)
        </div>
        <p style="font-size: 7.3pt; color: #475569; line-height: 1.28;">
          A transparent mathematical formula calculates priority from hazard severity, neighbor duplicate counts, time waiting, and safety risks (e.g. open manholes).
        </p>
      </div>

      <div class="card">
        <div style="font-size: 8.1pt; font-weight: 700; color: #0C1322; margin-bottom: 2px;">
          3. Authority Jurisdiction Routing
        </div>
        <p style="font-size: 7.3pt; color: #475569; line-height: 1.28;">
          The system matches the incident location and category to the responsible agency: City Corporations (CCC, DNCC, DSCC), WASA, or Power Utilities.
        </p>
      </div>

      <div class="card">
        <div style="font-size: 8.1pt; font-weight: 700; color: #0C1322; margin-bottom: 2px;">
          4. Field Crew Dispatch & Updates
        </div>
        <p style="font-size: 7.3pt; color: #475569; line-height: 1.28;">
          Municipal officers review prioritized work orders. When crews deploy, the case updates to <strong>In Progress</strong> with transparent timestamps.
        </p>
      </div>
    </div>

    <!-- Visual Before/After Resolution -->
    <div class="screenshot-container">
      <img src="${evidenceSliderImg}" alt="Verified Resolution Before and After Slider" class="screenshot-img" style="max-height: 98mm; object-fit: contain; background: #FFFFFF;" />
      <div class="screenshot-caption">
        <span><strong>Two-Party Verified Resolution:</strong> Interactive Before/After evidence slider showing waste site before repair vs. restored area</span>
        <span style="color: #059669; font-weight: 700;">Zero Ghost Closures</span>
      </div>
    </div>

    <!-- Two-Party Verification & Responsible AI -->
    <div class="grid-2">
      <!-- Two-Party Verification -->
      <div class="card" style="border-left: 3px solid #059669; background: #F0FDF4;">
        <div style="font-size: 8pt; font-weight: 700; color: #065F46; margin-bottom: 2px;">
          📸 5. Two-Party Verified Resolution
        </div>
        <p style="font-size: 7.2pt; color: #166534; line-height: 1.28;">
          No case is closed without photographic proof. Repair crews upload an "After" photo, and citizens visually verify that the fix was actually completed before the ticket resolves.
        </p>
      </div>

      <!-- Responsible AI Notice -->
      <div class="card" style="border-left: 3px solid #D97706; background: #FFFBEB;">
        <div style="font-size: 8pt; font-weight: 700; color: #92400E; margin-bottom: 2px;">
          ⚖️ Responsible AI Principles
        </div>
        <p style="font-size: 7.2pt; color: #78350F; line-height: 1.28;">
          AI assists reporting and categorization—it does not replace human engineers or guarantee instant municipal work. Low-confidence cases are always routed for human officer review.
        </p>
      </div>
    </div>
  </div>

  <div class="footer">
    <div class="footer-left">
      <span class="footer-dot"></span>
      <span><strong>Urban Fix BD</strong> — Quick Product Guide</span>
      <span>·</span>
      <span>Document UFIX-PUB-2026</span>
    </div>
    <div class="page-number">Page 3 of 4</div>
  </div>
</div>


<!-- ========================================== -->
<!-- PAGE 4: IMPACT & CLOSING                  -->
<!-- ========================================== -->
<div class="page" id="page-4">
  <div class="header">
    <div class="brand-group">
      <img src="${logoBase64}" alt="Logo" class="brand-logo" />
      <div class="brand-text">
        <h1>Urban Fix BD</h1>
        <p>Report Smarter. Resolve Better.</p>
      </div>
    </div>
    <div class="header-badges">
      <span class="badge badge-emerald">Impact & Governance</span>
      <span class="badge badge-slate">Open Source</span>
    </div>
  </div>

  <div class="content">
    <div>
      <div class="section-tag">Value & Community</div>
      <h2 class="main-heading">Impact, Value & Civic Accountability</h2>
      <p class="sub-heading">Bridging the gap between active citizens and municipal administrations across Bangladesh.</p>
    </div>

    <!-- Dual Benefit Cards -->
    <div class="grid-2">
      <!-- Citizen Benefits -->
      <div class="card" style="border-top: 3px solid #059669; padding: 10px 12px;">
        <div style="display: flex; align-items: center; gap: 5px; margin-bottom: 6px;">
          <span style="font-size: 13pt;">👥</span>
          <div>
            <div style="font-size: 8.8pt; font-weight: 800; color: #065F46;">For Everyday Citizens</div>
            <div style="font-size: 6.8pt; color: #059669; font-weight: 600;">Simplicity, speed, and transparency</div>
          </div>
        </div>
        <ul class="feature-list">
          <li class="feature-item">
            <span class="bullet-icon">⚡</span>
            <div><strong>Effortless Reporting:</strong> File an issue in seconds without writing formal letters or navigating complex offices.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">📸</span>
            <div><strong>Photo-First Convenience:</strong> No technical knowledge needed—just snap a photo of what’s broken.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">👁️</span>
            <div><strong>Real-Time Transparency:</strong> Track every stage from acknowledgment to crew dispatch to final repair.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">✅</span>
            <div><strong>Visual Evidence:</strong> Compare Before & After photos to ensure genuine work was performed.</div>
          </li>
        </ul>
      </div>

      <!-- Authority Benefits -->
      <div class="card" style="border-top: 3px solid #0284C7; padding: 10px 12px;">
        <div style="display: flex; align-items: center; gap: 5px; margin-bottom: 6px;">
          <span style="font-size: 13pt;">🏛️</span>
          <div>
            <div style="font-size: 8.8pt; font-weight: 800; color: #0369A1;">For Municipal Authorities</div>
            <div style="font-size: 6.8pt; color: #0284C7; font-weight: 600;">Data-driven city operations</div>
          </div>
        </div>
        <ul class="feature-list">
          <li class="feature-item">
            <span class="bullet-icon">📊</span>
            <div><strong>Structured Geo-Data:</strong> Replaces messy social media complaints with organized, geotagged tickets.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">🎯</span>
            <div><strong>Objective Prioritization:</strong> Focus crews on high-severity hazards first using explainable scores.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">🔄</span>
            <div><strong>Reduced Inter-Agency Delay:</strong> Automated routing identifies whether CCC, WASA, or RHD is responsible.</div>
          </li>
          <li class="feature-item">
            <span class="bullet-icon">🔒</span>
            <div><strong>Auditable Accountability:</strong> Permanent Before/After photo archives verify public works expenditure.</div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Closing Message Card -->
    <div class="card-highlight" style="text-align: center; padding: 12px 14px;">
      <div style="font-size: 12pt; font-weight: 800; color: #064E3B; margin-bottom: 3px;">
        “Small actions can create cleaner, safer, and better communities.”
      </div>
      <p style="font-size: 7.8pt; color: #047857; line-height: 1.35; max-width: 90%; margin: 0 auto;">
        Urban Fix BD believes that when civic reporting becomes effortless for citizens and transparent for authorities, our neighborhoods become safer, cleaner, and more livable for everyone.
      </p>
    </div>

    <!-- Verified Project Information & Links Card -->
    <div class="card-navy" style="padding: 10px 13px;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; padding-bottom: 6px; margin-bottom: 8px;">
        <div>
          <div style="font-size: 10.5pt; font-weight: 800; color: #FFFFFF; letter-spacing: -0.01em;">Urban Fix BD</div>
          <div style="font-size: 7.2pt; color: #34D399; font-weight: 600;">Report Smarter. Resolve Better.</div>
        </div>
        <span class="badge" style="background: #1E293B; color: #38BDF8; border: 1px solid #334155;">Open Source Civic Tech</span>
      </div>

      <div class="grid-2" style="font-size: 7.4pt; gap: 7px;">
        <div>
          <div style="color: #94A3B8; font-size: 6.6pt; text-transform: uppercase;">Official GitHub Repository</div>
          <div style="color: #38BDF8; font-family: 'JetBrains Mono', monospace; font-weight: 600;">
            https://github.com/Arik09013/urban-fix-bd
          </div>
        </div>

        <div>
          <div style="color: #94A3B8; font-size: 6.6pt; text-transform: uppercase;">Lead Architect & Maintainer</div>
          <div style="color: #F8FAFC; font-weight: 600;">
            @Arik09013 <span style="color: #94A3B8;">(Open Source Community)</span>
          </div>
        </div>

        <div>
          <div style="color: #94A3B8; font-size: 6.6pt; text-transform: uppercase;">Target Municipalities</div>
          <div style="color: #F8FAFC;">
            Chattogram (CCC), Dhaka North (DNCC), Dhaka South (DSCC), WASAs
          </div>
        </div>

        <div>
          <div style="color: #94A3B8; font-size: 6.6pt; text-transform: uppercase;">Software License & Stack</div>
          <div style="color: #F8FAFC;">
            MIT License · React 19, FastAPI, Google Gemini AI
          </div>
        </div>
      </div>
    </div>

    <div style="text-align: center; font-size: 7pt; color: #64748B; margin-top: 2px;">
      Urban Fix BD was developed for the AI Builders Congress — Empowering citizens and municipalities with intelligent civic technology.
    </div>
  </div>

  <div class="footer">
    <div class="footer-left">
      <span class="footer-dot"></span>
      <span><strong>Urban Fix BD</strong> — Quick Product Guide</span>
      <span>·</span>
      <span>Document UFIX-PUB-2026</span>
    </div>
    <div class="page-number">Page 4 of 4</div>
  </div>
</div>

</body>
</html>
`;

async function main() {
  console.log("Writing HTML template to:", HTML_OUTPUT_PATH);
  fs.writeFileSync(HTML_OUTPUT_PATH, htmlTemplate, 'utf-8');

  console.log("Launching Headless Chrome via Playwright at:", CHROME_PATH);
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage();

  console.log("Loading HTML documentation content...");
  await page.setContent(htmlTemplate, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000); // ensure fonts render properly

  console.log("Rendering 4-Page A4 PDF documentation...");
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '0mm',
      bottom: '0mm',
      left: '0mm',
      right: '0mm'
    }
  });

  await browser.close();

  fs.writeFileSync(PDF_OUTPUT_PATH, pdfBuffer);
  console.log("Successfully generated PDF at:", PDF_OUTPUT_PATH);
  console.log("PDF File Size:", (pdfBuffer.length / 1024 / 1024).toFixed(2), "MB");
}

main().catch(err => {
  console.error("PDF generation error:", err);
  process.exit(1);
});
