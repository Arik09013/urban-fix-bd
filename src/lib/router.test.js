import { describe, it, expect } from 'vitest';
import {
  normalizeTab,
  normalizeAdminView,
  parseLocationRoute,
  buildRoutePath,
} from './router.js';

describe('SPA Router & Route Normalization', () => {
  it('safely normalizes valid tabs and rejects non-strings or event objects', () => {
    expect(normalizeTab('report')).toBe('report');
    expect(normalizeTab('ADMIN')).toBe('admin');
    expect(normalizeTab('unknown-route')).toBe('landing');
    // Regression: SyntheticEvent passed to logout/setActiveTab must never corrupt activeTab
    expect(normalizeTab({ type: 'click', target: {} })).toBe('landing');
    expect(normalizeTab(null)).toBe('landing');
    expect(normalizeTab(undefined)).toBe('landing');
  });

  it('normalizes admin views and blocks admin-only views for officers', () => {
    expect(normalizeAdminView('queue', 'admin')).toBe('reports');
    expect(normalizeAdminView('proofs', 'admin')).toBe('verification');
    expect(normalizeAdminView('verification', 'admin')).toBe('verification');
    expect(normalizeAdminView('verification', 'officer')).toBe('reports');
    expect(normalizeAdminView('contractors', 'officer')).toBe('reports');
    expect(normalizeAdminView('funding', 'officer')).toBe('reports');
    expect(normalizeAdminView('history', 'officer')).toBe('history');
    expect(normalizeAdminView('evidence', 'officer')).toBe('evidence');
    expect(normalizeAdminView('bogus', 'admin')).toBe('reports');
  });

  it('parses direct URLs and nested routes cleanly', () => {
    expect(parseLocationRoute({ pathname: '/', hash: '' })).toEqual({
      tab: 'landing',
      adminView: 'reports',
      trackId: null,
      reportId: null,
    });
    expect(parseLocationRoute({ pathname: '/track/CP-88390', hash: '' })).toEqual({
      tab: 'track',
      adminView: 'reports',
      trackId: 'CP-88390',
      reportId: null,
    });
    expect(parseLocationRoute({ pathname: '/admin/history', hash: '' })).toEqual({
      tab: 'admin',
      adminView: 'history',
      trackId: null,
      reportId: null,
    });
    expect(parseLocationRoute({ pathname: '/admin/reports/CP-101', hash: '' })).toEqual({
      tab: 'admin',
      adminView: 'reports',
      trackId: null,
      reportId: 'CP-101',
    });
    expect(parseLocationRoute({ pathname: '/nonexistent/path', hash: '' })).toEqual({
      tab: 'landing',
      adminView: 'reports',
      trackId: null,
      reportId: null,
    });
  });

  it('builds clean canonical paths for history synchronization', () => {
    expect(buildRoutePath({ tab: 'landing' })).toBe('/');
    expect(buildRoutePath({ tab: 'report' })).toBe('/report');
    expect(buildRoutePath({ tab: 'track', trackId: 'CP-101' })).toBe('/track/CP-101');
    expect(buildRoutePath({ tab: 'admin', adminView: 'reports' })).toBe('/admin');
    expect(buildRoutePath({ tab: 'admin', adminView: 'history' })).toBe('/admin/history');
    expect(buildRoutePath({ tab: 'admin', reportId: 'CP-101' })).toBe('/admin/reports/CP-101');
  });
});
