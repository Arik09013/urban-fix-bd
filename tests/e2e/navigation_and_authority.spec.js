import { expect, test } from '@playwright/test';

const mockOfficerCCC = {
  user_id: 'OFF-CCC-01',
  username: 'officer.ccc',
  role: 'officer',
  authority_id: 'AUTH-CCC',
  name: 'Engr. Nazmul Huda',
  department: 'Engineering Department (Road Maintenance)',
  csrf_token: 'csrf-ccc',
};

const mockAdmin = {
  user_id: 'ADMIN',
  username: 'admin',
  email: 'admin',
  role: 'admin',
  name: 'UrbanFix Administrator',
  csrf_token: 'csrf-admin',
};

const mockComplaints = {
  complaints: [
    {
      complaint_id: 'CP-501',
      category: 'Road Infrastructure',
      description: 'Severe road depression near GEC Circle',
      summary: 'Asphalt collapse requiring immediate patching.',
      location: { area: 'GEC Circle, Chattogram', latitude: 22.359, longitude: 91.821 },
      severity: 'Critical',
      status: 'In Progress',
      priority_score: 95,
      confidence: 0.94,
      created_at: '2026-11-01T10:00:00Z',
      image_url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=600',
      assigned_authority: {
        authority_id: 'AUTH-CCC',
        authority_name: 'Chattogram City Corporation',
        short_code: 'CCC',
        department: 'Engineering Department (Road Maintenance)',
        routing_status: 'assigned',
      },
      status_history: [
        { status: 'Reported', note: 'Citizen submitted report.', at: '2026-11-01T10:00:00Z' },
        { status: 'In Progress', note: 'Repair crew mobilized.', at: '2026-11-01T12:00:00Z' },
      ],
    },
    {
      complaint_id: 'CP-502',
      category: 'Waste Management',
      description: 'Overflowing bin near Gulshan 2',
      location: { area: 'Gulshan 2, Dhaka', latitude: 23.794, longitude: 90.414 },
      severity: 'High',
      status: 'Submitted',
      priority_score: 78,
      created_at: '2026-11-02T08:00:00Z',
      assigned_authority: {
        authority_id: 'AUTH-DNCC',
        authority_name: 'Dhaka North City Corporation',
        short_code: 'DNCC',
        department: 'Waste Management Department',
        routing_status: 'assigned',
      },
    },
  ],
  pagination: { total: 2, has_more: false },
};

test.describe('Cross-Page Navigation, Black-Screen Prevention & Authority Workflow', () => {
  test('Logout never produces a blank or black screen and allows immediate re-login on same browser', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    let activeSession = mockAdmin;

    await page.route('**/api/auth/me', (route) => {
      if (!activeSession) return route.fulfill({ status: 401, json: { detail: 'Not logged in' } });
      return route.fulfill({ json: activeSession });
    });
    await page.route('**/api/auth/logout', (route) => {
      activeSession = null;
      return route.fulfill({ json: { message: 'Logged out' } });
    });
    await page.route('**/api/auth/demo-officer-login', (route) => {
      activeSession = mockOfficerCCC;
      return route.fulfill({ json: mockOfficerCCC });
    });
    await page.route('**/api/complaints', (route) => route.fulfill({ json: mockComplaints }));
    await page.route('**/api/dashboard', (route) => route.fulfill({ json: { stats: {}, insight: 'Prioritize Critical road repairs.' } }));
    await page.route('**/api/contractors', (route) => route.fulfill({ json: { contractors: [] } }));
    await page.route('**/api/repair-requests', (route) => route.fulfill({ json: { requests: [] } }));

    await page.goto('/admin');
    await expect(page.getByText('Authority Command Dashboard')).toBeVisible();
    await expect(page.getByText('CP-501')).toBeVisible();
    await expect(page.getByText('CP-502')).toBeVisible();

    // Logout from Authority Dashboard -> must render full visible Landing page
    await page.getByTestId('officer-logout-btn').click();
    await expect(page.locator('main')).not.toBeEmpty();
    await expect(page.getByRole('heading', { name: /See a problem in your area/i })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');

    // Re-login as CCC Officer on the same browser -> scoped cleanly to CCC reports only
    await page.getByRole('button', { name: /Authority Portal/i }).click();
    await page.getByTestId('login-officer.ccc').click();
    await expect(page.getByText('Engr. Nazmul Huda Workspace')).toBeVisible();
    await expect(page.getByText('CP-501')).toBeVisible();
    await expect(page.getByText('CP-502')).toHaveCount(0);

    const fatalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('net::ERR_') && !e.includes('Failed to load resource')
    );
    expect(fatalErrors).toHaveLength(0);
  });

  test('Authority workflow: open Report Details, add remark, upload evidence, return to report list', async ({ page }) => {
    const incidentDetail = {
      complaint: { ...mockComplaints.complaints[0] },
      contractor_matches: [],
      offers: [],
      recommended_action: 'Upload completion photo once repair is finished.',
      risk_signals: ['Public safety risk'],
    };

    await page.route('**/api/auth/me', (route) => route.fulfill({ json: mockOfficerCCC }));
    await page.route('**/api/complaints', (route) => route.fulfill({ json: mockComplaints }));
    await page.route('**/api/repair-requests', (route) => route.fulfill({ json: { requests: [] } }));
    await page.route('**/api/operations/incidents/CP-501', (route) => route.fulfill({ json: incidentDetail }));
    await page.route('**/api/complaints/CP-501/progress', (route) => {
      incidentDetail.complaint.status_history.push({
        status: 'Progress Update',
        note: 'Bitumen poured and compacted.',
        at: '2026-11-01T14:00:00Z',
      });
      return route.fulfill({ json: incidentDetail.complaint });
    });
    await page.route('**/api/complaints/CP-501/evidence/upload', (route) => {
      incidentDetail.complaint.status = 'Evidence Uploaded';
      incidentDetail.complaint.after_image_url =
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=600';
      return route.fulfill({ json: incidentDetail.complaint });
    });

    await page.goto('/admin');
    await expect(page.getByText('Report Management')).toBeVisible();

    // Open CP-501 details
    await page.getByTestId('open-report-CP-501').click();
    await expect(page.getByTestId('report-detail-view')).toBeVisible();
    await expect(page.getByText('AI Classification')).toBeVisible();
    await expect(page.getByText('Report History')).toBeVisible();

    // Add progress remark
    await page.getByLabel(/Add Progress Remark/i).fill('Bitumen poured and compacted.');
    await page.getByRole('button', { name: /Save Remark/i }).click();
    await expect(page.getByText('Bitumen poured and compacted.')).toBeVisible();

    // Upload resolution evidence
    await page.locator('input[type="file"]').setInputFiles({
      name: 'repaired-road.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      ),
    });
    await page.getByPlaceholder(/Describe completed work on site/i).fill('Surface fully restored.');
    await page.getByRole('button', { name: /Submit Resolution Evidence/i }).click();
    await expect(page.getByText('Under Review')).toBeVisible();

    // Return to Report Management list
    await page.getByRole('button', { name: /Back to Reports/i }).click();
    await expect(page.getByText('Report Management')).toBeVisible();
    await expect(page.getByText('CP-501')).toBeVisible();
  });

  test('Repeated cross-page navigation, direct URL access, nested refresh, and API failure recovery', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ json: mockOfficerCCC }));
    await page.route('**/api/complaints', (route) =>
      route.fulfill({ status: 500, json: { detail: 'Temporary upstream failure' } })
    );
    await page.route('**/api/repair-requests', (route) => route.fulfill({ json: { requests: [] } }));
    await page.route('**/api/operations/work-history*', (route) =>
      route.fulfill({ json: { items: [], total: 0, total_pages: 1 } })
    );

    // Direct URL to nested route /admin/history
    await page.goto('/admin/history');
    await expect(page.getByTestId('authority-work-history')).toBeVisible();

    // Reload nested route — must still render cleanly
    await page.reload();
    await expect(page.getByTestId('authority-work-history')).toBeVisible();

    // Switch back to Reports -> must show Retry banner for 500 error (never blank/black)
    await page.getByRole('button', { name: /Reports & Overview/i }).first().click();
    await expect(page.getByTestId('api-error-banner')).toBeVisible();

    // Navigate rapidly across citizen routes and back
    await page.getByRole('button', { name: 'UrbanFix home' }).click();
    await expect(page.getByRole('heading', { name: /See a problem in your area/i })).toBeVisible();

    await page.goto('/track');
    await expect(page.getByRole('heading', { name: /Track a Report/i })).toBeVisible();

    await page.goto('/report');
    await expect(page.getByRole('heading', { name: /Report a Civic Problem/i })).toBeVisible();

    await page.goto('/unknown-page-404');
    await expect(page.getByRole('heading', { name: /See a problem in your area/i })).toBeVisible();
    await expect(page.getByTestId('error-boundary-fallback')).not.toBeVisible();
  });
});
