export const VALID_TABS = new Set([
  'landing',
  'report',
  'track',
  'map',
  'admin',
  'community',
  'contractor',
  'docs',
]);

export const VALID_ADMIN_VIEWS = new Set([
  'overview',
  'reports',
  'verification',
  'history',
  'evidence',
  'map',
  'contractors',
  'funding',
  'whatsapp',
]);

// Map legacy admin sub-routes to the streamlined navigation keys
const ADMIN_VIEW_ALIASES = {
  queue: 'reports',
  review: 'reports',
  proofs: 'verification',
};

export function normalizeTab(tab) {
  if (typeof tab !== 'string') return 'landing';
  const cleaned = tab.trim().toLowerCase();
  return VALID_TABS.has(cleaned) ? cleaned : 'landing';
}

export function normalizeAdminView(view, role = 'admin') {
  if (typeof view !== 'string') return 'reports';
  const raw = view.trim().toLowerCase();
  const mapped = ADMIN_VIEW_ALIASES[raw] || raw;
  const adminOnly = new Set(['verification', 'contractors', 'funding']);
  if (role === 'officer' && adminOnly.has(mapped)) {
    return 'reports';
  }
  return VALID_ADMIN_VIEWS.has(mapped) ? mapped : 'reports';
}

export function parseLocationRoute(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) {
    return { tab: 'landing', adminView: 'reports', trackId: null, reportId: null };
  }

  const pathname = (loc.pathname || '/').replace(/\/+$/, '') || '/';
  const hash = (loc.hash || '').replace(/^#\/?/, '').trim();
  const segments = pathname.split('/').filter(Boolean);
  const first = (segments[0] || hash.split('/')[0] || '').toLowerCase();

  if (!first || first === 'home' || first === 'landing') {
    return { tab: 'landing', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'docs') {
    return { tab: 'docs', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'report') {
    return { tab: 'report', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'track') {
    const trackId = segments[1] ? decodeURIComponent(segments[1]) : null;
    return { tab: 'track', adminView: 'reports', trackId, reportId: null };
  }

  if (first === 'map') {
    return { tab: 'map', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'community') {
    return { tab: 'community', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'contractor') {
    return { tab: 'contractor', adminView: 'reports', trackId: null, reportId: null };
  }

  if (first === 'admin' || first === 'authority') {
    const sub = (segments[1] || '').toLowerCase();
    if (sub === 'reports' && segments[2]) {
      return {
        tab: 'admin',
        adminView: 'reports',
        trackId: null,
        reportId: decodeURIComponent(segments[2]),
      };
    }
    const view = sub ? normalizeAdminView(sub) : 'reports';
    return { tab: 'admin', adminView: view, trackId: null, reportId: null };
  }

  // Fallback safely to landing for any unknown route — never render blank screen
  return { tab: 'landing', adminView: 'reports', trackId: null, reportId: null };
}

export function buildRoutePath({ tab, adminView = 'reports', trackId = null, reportId = null }) {
  const safeTab = normalizeTab(tab);
  if (safeTab === 'landing') return '/';
  if (safeTab === 'track' && trackId) {
    return `/track/${encodeURIComponent(trackId)}`;
  }
  if (safeTab === 'admin') {
    if (reportId) {
      return `/admin/reports/${encodeURIComponent(reportId)}`;
    }
    if (adminView && adminView !== 'reports' && VALID_ADMIN_VIEWS.has(adminView)) {
      return `/admin/${adminView}`;
    }
    return '/admin';
  }
  return `/${safeTab}`;
}
