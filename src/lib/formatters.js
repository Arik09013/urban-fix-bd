import { API_BASE } from './api.js';

export const safeStorage = {
  get(storageType, key, fallback = null) {
    try {
      if (typeof window === 'undefined') return fallback;
      const store = storageType === 'local' ? window.localStorage : window.sessionStorage;
      const val = store?.getItem(key);
      return val !== null && val !== undefined ? val : fallback;
    } catch {
      return fallback;
    }
  },
  set(storageType, key, value) {
    try {
      if (typeof window === 'undefined') return;
      const store = storageType === 'local' ? window.localStorage : window.sessionStorage;
      store?.setItem(key, value);
    } catch {
      // Ignore storage quota or private-mode security errors
    }
  },
  remove(storageType, key) {
    try {
      if (typeof window === 'undefined') return;
      const store = storageType === 'local' ? window.localStorage : window.sessionStorage;
      store?.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

export const getMediaBaseUrl = () => {
  if (typeof window !== 'undefined' && window.URBANFIX_MEDIA_BASE) {
    return window.URBANFIX_MEDIA_BASE.replace(/\/+$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    window.URBANFIX_API_BASE &&
    typeof window.URBANFIX_API_BASE === 'string' &&
    window.URBANFIX_API_BASE.startsWith('http')
  ) {
    try {
      return new URL(window.URBANFIX_API_BASE).origin;
    } catch {
      // ignore invalid URL
    }
  }
  if (typeof API_BASE === 'string' && API_BASE.startsWith('http')) {
    try {
      return new URL(API_BASE).origin;
    } catch {
      // ignore invalid URL
    }
  }
  return typeof window !== 'undefined' && window.location ? window.location.origin : '';
};

export const absoluteMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const base = getMediaBaseUrl();
  const path = url.startsWith('/') ? url : `/${url}`;
  return base ? `${base}${path}` : path;
};

export const formatLocation = (loc) => {
  if (!loc) return 'Location pending';
  if (typeof loc === 'string') {
    const trimmed = loc.trim();
    return trimmed || 'Location pending';
  }
  if (typeof loc === 'object' && !Array.isArray(loc)) {
    if (typeof loc.area === 'string' && loc.area.trim()) {
      return loc.area.trim();
    }
    if (typeof loc.address === 'string' && loc.address.trim()) {
      return loc.address.trim();
    }
    if (typeof loc.name === 'string' && loc.name.trim()) {
      return loc.name.trim();
    }

    const lat = loc.latitude !== undefined ? loc.latitude : loc.lat;
    const lng = loc.longitude !== undefined ? loc.longitude : loc.lng;

    if (lat !== undefined && lng !== undefined && lat !== null && lng !== null) {
      const numLat = Number(lat);
      const numLng = Number(lng);
      if (Number.isFinite(numLat) && Number.isFinite(numLng)) {
        return `${numLat}, ${numLng}`;
      }
    }

    return 'Location pending';
  }
  if (Array.isArray(loc)) {
    return 'Location pending';
  }
  return String(loc);
};

export const formatDate = (dateString, lang = 'en', includeTime = true) => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return String(dateString);
    const options = includeTime
      ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: 'short', day: 'numeric' };
    return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', options);
  } catch {
    return String(dateString);
  }
};

export const DEMO_IMAGE_BY_CATEGORY = {
  'Road Infrastructure':
    'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=800',
  'Drainage / Sewerage':
    'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&q=80&w=800',
  'Waste Management':
    'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800',
};

export const normalizeReport = (item) => {
  if (!item || typeof item !== 'object') {
    return {
      id: 'UNKNOWN',
      title: 'Civic Issue',
      category: 'Other',
      severity: 'Medium',
      status: 'Submitted',
      location: 'Location pending',
      coordinates: { lat: null, lng: null },
      confidence: null,
      duplicates: 0,
      beforeImage: null,
      afterImage: null,
      timeline: [],
    };
  }

  const complaintId = item.complaint_id || item.id || 'UNKNOWN';
  let beforeUrl =
    item.image_url ||
    item.beforeImage ||
    (item.data_label === 'Demo' ? DEMO_IMAGE_BY_CATEGORY[item.category] : null);

  if (
    beforeUrl &&
    typeof beforeUrl === 'string' &&
    beforeUrl.startsWith('/uploads/') &&
    !beforeUrl.includes('sig=') &&
    !beforeUrl.includes('token=')
  ) {
    const storedToken = safeStorage.get('session', `urbanfix-reporter-${complaintId}`);
    if (storedToken) {
      beforeUrl = `${beforeUrl}${beforeUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(storedToken)}`;
    }
  }

  let afterUrl =
    item.resolution_evidence?.after_image_url ||
    item.resolution_evidence?.url ||
    item.after_image_url ||
    item.afterImage ||
    null;

  if (
    afterUrl &&
    typeof afterUrl === 'string' &&
    afterUrl.startsWith('/uploads/') &&
    !afterUrl.includes('sig=') &&
    !afterUrl.includes('token=')
  ) {
    const storedToken = safeStorage.get('session', `urbanfix-reporter-${complaintId}`);
    if (storedToken) {
      afterUrl = `${afterUrl}${afterUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(storedToken)}`;
    }
  }

  const rawTimeline = Array.isArray(item.status_history)
    ? item.status_history
    : Array.isArray(item.timeline)
    ? item.timeline
    : [];

  return {
    ...item,
    id: complaintId,
    title: item.description || item.title || item.summary || 'Civic Issue',
    location: formatLocation(item.location),
    rawLocation: item.location,
    coordinates: item.coordinates || {
      lat: item.location?.latitude ?? item.location?.lat ?? null,
      lng: item.location?.longitude ?? item.location?.lng ?? null,
    },
    confidence:
      typeof item.confidence === 'number'
        ? `${item.needs_review ? 'Needs Human Review' : 'AI Confidence'} (${Math.round(item.confidence * 100)}%)`
        : item.confidence,
    confidenceScore: typeof item.confidence === 'number' ? Math.round(item.confidence * 100) : null,
    duplicates: item.duplicate_count ?? item.duplicates ?? 0,
    beforeImage: absoluteMediaUrl(beforeUrl),
    afterImage: absoluteMediaUrl(afterUrl),
    submittedAt: item.created_at || item.reportedAt || null,
    updatedAt: item.updated_at || item.work_completed_at || item.created_at || item.reportedAt || null,
    timeline: rawTimeline.map((entry) => ({
      step: entry?.status || entry?.step || 'Update',
      time: entry?.at ? new Date(entry.at).toLocaleString() : entry?.time || '',
      note: entry?.note || '',
      actorRole: entry?.actor_role || null,
      done: entry?.done !== false,
    })),
  };
};

export const getStatusDisplay = (status, item = null) => {
  const isVerified =
    status === 'Resolved' ||
    Boolean(item?.admin_verified) ||
    item?.verification_status === 'Verified';

  if (isVerified) {
    return {
      key: 'resolved',
      label: 'Resolved',
      badgeClass:
        'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      dotClass: 'bg-emerald-500',
    };
  }
  if (status === 'Rejected') {
    return {
      key: 'rejected',
      label: 'Rejected',
      badgeClass:
        'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
      dotClass: 'bg-red-500',
    };
  }
  if (status === 'Evidence Uploaded' || status === 'Verification' || status === 'Resolution Submitted') {
    return {
      key: 'under_review',
      label: status === 'Evidence Uploaded' ? 'Under Review' : status,
      badgeClass:
        'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      dotClass: 'bg-sky-500',
    };
  }
  if (status === 'In Progress' || status === 'Acknowledged') {
    return {
      key: 'in_progress',
      label: status,
      badgeClass:
        'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      dotClass: 'bg-amber-500',
    };
  }
  if (status === 'Needs Review' || status === 'Reopened - Needs Review') {
    return {
      key: 'under_review',
      label: status === 'Reopened - Needs Review' ? 'Reopened' : 'Under Review',
      badgeClass:
        'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      dotClass: 'bg-purple-500',
    };
  }
  return {
    key: 'pending',
    label: status === 'Assigned' ? 'Assigned' : 'Pending',
    badgeClass:
      'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    dotClass: 'bg-slate-400',
  };
};

export const getSeverityDisplay = (severity) => {
  switch (severity) {
    case 'Critical':
      return {
        label: 'Critical',
        badgeClass:
          'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
      };
    case 'High':
      return {
        label: 'High',
        badgeClass:
          'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
      };
    case 'Medium':
      return {
        label: 'Medium',
        badgeClass:
          'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
    default:
      return {
        label: severity || 'Low',
        badgeClass:
          'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };
  }
};
