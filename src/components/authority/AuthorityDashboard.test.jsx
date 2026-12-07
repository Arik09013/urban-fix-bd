import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AuthorityDashboard from './AuthorityDashboard.jsx';
import { normalizeReport } from '../../lib/formatters.js';

const sampleReports = [
  normalizeReport({
    complaint_id: 'CP-101',
    category: 'Road Infrastructure',
    description: 'Deep pothole near Agrabad access road',
    summary: 'Severe asphalt crater blocking traffic.',
    location: { area: 'Agrabad, Chattogram', latitude: 22.326, longitude: 91.812 },
    severity: 'Critical',
    status: 'In Progress',
    priority_score: 94,
    confidence: 0.96,
    created_at: '2026-11-01T09:00:00Z',
    image_url: 'https://example.com/before-101.jpg',
    assigned_authority: {
      authority_id: 'AUTH-CCC',
      authority_name: 'Chattogram City Corporation',
      short_code: 'CCC',
      department: 'Engineering Department',
      routing_status: 'assigned',
    },
    status_history: [
      { status: 'Reported', note: 'Citizen submitted report.', at: '2026-11-01T09:00:00Z' },
      { status: 'In Progress', note: 'Crew mobilized.', at: '2026-11-01T11:00:00Z' },
    ],
  }),
  normalizeReport({
    complaint_id: 'CP-102',
    category: 'Waste Management',
    description: 'Overflowing waste container',
    location: { area: 'Nasirabad, Chattogram' },
    severity: 'High',
    status: 'Resolved',
    admin_verified: true,
    priority_score: 70,
    created_at: '2026-10-28T10:00:00Z',
  }),
];

describe('AuthorityDashboard SaaS Redesign', () => {
  const baseProps = {
    lang: 'en',
    authUser: {
      user_id: 'OFF-CCC-01',
      name: 'Engr. Nazmul Huda',
      role: 'officer',
      authority_id: 'AUTH-CCC',
      department: 'Engineering Department',
    },
    adminView: 'reports',
    onChangeView: vi.fn(),
    reports: sampleReports,
    filteredReports: sampleReports,
    reportCategories: ['Road Infrastructure', 'Waste Management'],
    dashboard: null,
    reportsLoading: false,
    reportsError: '',
    onRefreshData: vi.fn(),
    searchQuery: '',
    onSearchChange: vi.fn(),
    queueFilters: {
      days: 'all',
      state: 'all',
      category: 'all',
      severity: 'all',
      sort: 'priority',
      highPriorityOnly: false,
    },
    onQueueFiltersChange: vi.fn(),
    onResetQueueFilters: vi.fn(),
    operationDetail: null,
    operationLoading: false,
    operationError: '',
    onInspectIncident: vi.fn(),
    onCloseIncident: vi.fn(),
    onRetryIncident: vi.fn(),
    nextOperationalStatus: (r) => (r.status === 'Submitted' ? 'Acknowledged' : null),
    onQuickStatusAdvance: vi.fn(),
    onOfficerStatusUpdate: vi.fn(),
    onOfficerProgressUpdate: vi.fn().mockResolvedValue(true),
    onEvidenceUpload: vi.fn().mockResolvedValue(true),
    onEditEvidenceNote: vi.fn().mockResolvedValue(true),
    onAdminVerify: vi.fn().mockResolvedValue(true),
    onReviewReport: vi.fn(),
    offerForm: { contractor_id: '', budget_cap: '', sla_hours: 24 },
    onOfferFormChange: vi.fn(),
    onAssignContractor: vi.fn(),
    onChangeOfferStatus: vi.fn(),
    contractors: [],
    repairRequests: [],
    fundingBudgets: {},
    onSwitchAuthority: vi.fn(),
    onLogout: vi.fn(),
    showToast: vi.fn(),
  };

  it('renders KPI overview cards, visual analytics, and centralized report table', () => {
    render(<AuthorityDashboard {...baseProps} />);

    expect(screen.getByText('Engr. Nazmul Huda Workspace')).toBeInTheDocument();
    expect(screen.getByText('Total Assigned')).toBeInTheDocument();
    expect(screen.getByText('Critical & High')).toBeInTheDocument();
    expect(screen.getByText('Status Breakdown')).toBeInTheDocument();
    expect(screen.getByText('Reports by Category')).toBeInTheDocument();
    expect(screen.getByText('Report Management')).toBeInTheDocument();
    expect(screen.getByText('CP-101')).toBeInTheDocument();
    expect(screen.getByText('CP-102')).toBeInTheDocument();
  });

  it('displays API error banner with retry action when reports fail to load', () => {
    const retrySpy = vi.fn();
    render(
      <AuthorityDashboard
        {...baseProps}
        reportsError="Network timeout"
        onRefreshData={retrySpy}
      />
    );

    expect(screen.getByTestId('api-error-banner')).toBeInTheDocument();
    expect(screen.getByText('Network timeout')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(retrySpy).toHaveBeenCalled();
  });

  it('opens Report Details with AI info, history, remark form, and evidence upload', async () => {
    const onAddRemark = vi.fn().mockResolvedValue(true);
    const onUploadEvidence = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();

    render(
      <AuthorityDashboard
        {...baseProps}
        operationDetail={{
          complaint: sampleReports[0],
          contractor_matches: [],
          offers: [],
          recommended_action: 'Upload completion photo after asphalt compaction.',
          risk_signals: ['Public safety risk'],
        }}
        onOfficerProgressUpdate={onAddRemark}
        onEvidenceUpload={onUploadEvidence}
        onCloseIncident={onClose}
      />
    );

    expect(screen.getByTestId('report-detail-view')).toBeInTheDocument();
    expect(screen.getByText('AI Classification')).toBeInTheDocument();
    expect(screen.getByText('Report History')).toBeInTheDocument();
    expect(screen.getByText('Public safety risk')).toBeInTheDocument();

    // Submit progress remark
    const remarkInput = screen.getByLabelText(/Add Progress Remark/i);
    fireEvent.change(remarkInput, { target: { value: 'Asphalt crew arrived on site.' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Remark/i }));

    await waitFor(() => {
      expect(onAddRemark).toHaveBeenCalledWith('CP-101', 'Asphalt crew arrived on site.');
    });

    // Submit resolution evidence
    const file = new File(['img'], 'fixed.jpg', { type: 'image/jpeg' });
    const fileInput = document.querySelector('input[type="file"]');
    fireEvent.change(fileInput, { target: { files: [file] } });
    const noteInput = screen.getByPlaceholderText(/Describe completed work on site/i);
    fireEvent.change(noteInput, { target: { value: 'Pothole filled and compacted.' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Resolution Evidence/i }));

    await waitFor(() => {
      expect(onUploadEvidence).toHaveBeenCalledWith('CP-101', file, 'Pothole filled and compacted.');
    });

    // Back button closes detail view
    fireEvent.click(screen.getByRole('button', { name: /Back to Reports/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
