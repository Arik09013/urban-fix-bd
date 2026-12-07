import React, { useMemo } from 'react';
import Icon from '../Icon';

export default function AuthorityOverview({
  reports = [],
  dashboard = null,
  lang = 'en',
  onQuickFilter,
  activeStateFilter = 'all',
  activeSeverityFilter = 'all',
}) {
  const metrics = useMemo(() => {
    const total = reports.length;
    const resolved = reports.filter(
      (r) => r.status === 'Resolved' || Boolean(r.admin_verified)
    ).length;
    const inProgress = reports.filter((r) =>
      ['Acknowledged', 'In Progress'].includes(r.status)
    ).length;
    const underReview = reports.filter((r) =>
      ['Needs Review', 'Evidence Uploaded', 'Verification', 'Resolution Submitted', 'Reopened - Needs Review'].includes(r.status)
    ).length;
    const rejected = reports.filter((r) => r.status === 'Rejected').length;
    const pending = reports.filter((r) =>
      ['Submitted', 'Assigned', 'Contractor Offer Sent'].includes(r.status)
    ).length;
    const criticalHigh = reports.filter(
      (r) =>
        ['Critical', 'High'].includes(r.severity) &&
        r.status !== 'Resolved' &&
        !r.admin_verified
    ).length;
    const needsReview = reports.filter(
      (r) => r.needs_review || r.status === 'Needs Review'
    ).length;
    const awaitingVerification = reports.filter((r) =>
      ['Evidence Uploaded', 'Verification', 'Resolution Submitted'].includes(r.status)
    ).length;

    const categoryMap = {};
    reports.forEach((r) => {
      const cat = r.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });
    const topCategories = Object.entries(categoryMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      total,
      pending,
      inProgress,
      underReview,
      resolved,
      rejected,
      criticalHigh,
      needsReview,
      awaitingVerification,
      topCategories,
      resolutionRate,
    };
  }, [reports]);

  const kpiCards = [
    {
      id: 'all',
      label: lang === 'bn' ? 'মোট অভিযোগ' : 'Total Assigned',
      value: metrics.total,
      sub: `${metrics.resolutionRate}% ${lang === 'bn' ? 'সমাধানের হার' : 'resolution rate'}`,
      icon: 'inbox',
      accent: 'text-slate-900 dark:text-white',
      iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
      active: activeStateFilter === 'all' && activeSeverityFilter === 'all',
      onClick: () => onQuickFilter?.({ state: 'all', severity: 'all' }),
    },
    {
      id: 'pending',
      label: lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending',
      value: metrics.pending + metrics.needsReview,
      sub:
        metrics.needsReview > 0
          ? `${metrics.needsReview} ${lang === 'bn' ? 'পর্যালোচনা প্রয়োজন' : 'needs review'}`
          : lang === 'bn' ? 'ব্যবস্থার অপেক্ষায়' : 'Awaiting dispatch',
      icon: 'clock',
      accent: 'text-slate-900 dark:text-white',
      iconBg: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400',
      active: activeStateFilter === 'pending',
      onClick: () => onQuickFilter?.({ state: 'pending', severity: 'all' }),
    },
    {
      id: 'in_progress',
      label: lang === 'bn' ? 'চলমান কাজ' : 'In Progress',
      value: metrics.inProgress,
      sub:
        metrics.awaitingVerification > 0
          ? `${metrics.awaitingVerification} ${lang === 'bn' ? 'যাচাই অপেক্ষমাণ' : 'awaiting review'}`
          : lang === 'bn' ? 'মাঠপর্যায়ে সক্রিয়' : 'Active field work',
      icon: 'play',
      accent: 'text-amber-700 dark:text-amber-400',
      iconBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400',
      active: activeStateFilter === 'in_progress',
      onClick: () => onQuickFilter?.({ state: 'in_progress', severity: 'all' }),
    },
    {
      id: 'resolved',
      label: lang === 'bn' ? 'সমাধানকৃত' : 'Resolved',
      value: metrics.resolved,
      sub: lang === 'bn' ? 'যাচাইকৃত সম্পন্ন' : 'Verified & closed',
      icon: 'check-circle-2',
      accent: 'text-emerald-700 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400',
      active: activeStateFilter === 'resolved',
      onClick: () => onQuickFilter?.({ state: 'resolved', severity: 'all' }),
    },
    {
      id: 'critical_high',
      label: lang === 'bn' ? 'জরুরি ও উচ্চ অগ্রাধিকার' : 'Critical & High',
      value: metrics.criticalHigh,
      sub: lang === 'bn' ? 'অমীমাংসিত জরুরি কেস' : 'Open urgent cases',
      icon: 'alert-triangle',
      accent: metrics.criticalHigh > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white',
      iconBg: 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400',
      active: activeStateFilter === 'high_priority',
      onClick: () => onQuickFilter?.({ state: 'high_priority', severity: 'all' }),
    },
  ];

  const statusDistribution = [
    { label: lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending', count: metrics.pending, color: 'bg-slate-400 dark:bg-slate-500' },
    { label: lang === 'bn' ? 'পর্যালোচনাধীন' : 'Under Review', count: metrics.underReview, color: 'bg-sky-500' },
    { label: lang === 'bn' ? 'চলমান' : 'In Progress', count: metrics.inProgress, color: 'bg-amber-500' },
    { label: lang === 'bn' ? 'সমাধানকৃত' : 'Resolved', count: metrics.resolved, color: 'bg-emerald-500' },
    ...(metrics.rejected > 0
      ? [{ label: lang === 'bn' ? 'প্রত্যাখ্যাত' : 'Rejected', count: metrics.rejected, color: 'bg-red-500' }]
      : []),
  ];

  return (
    <section aria-label="Authority Overview" className="space-y-4">
      {/* KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {kpiCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            className={`text-left p-4 rounded-xl border transition-all cursor-pointer shadow-saas-xs ${
              card.active
                ? 'bg-white dark:bg-[#111622] border-slate-900 dark:border-slate-300 ring-1 ring-slate-900/5 dark:ring-white/10'
                : 'bg-white dark:bg-[#111622] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-saas-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon name={card.icon} className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className={`text-2xl font-semibold tracking-tight mt-2.5 tabular-nums ${card.accent}`}>
              {card.value}
            </div>
            <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 truncate">
              {card.sub}
            </div>
          </button>
        ))}
      </div>

      {/* SIMPLE VISUAL ANALYTICS */}
      {metrics.total > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Status Distribution */}
          <div className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3.5 shadow-saas-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Icon name="bar-chart-3" className="w-3.5 h-3.5 text-slate-400" />
                <span>{lang === 'bn' ? 'স্ট্যাটাস বিশ্লেষণ' : 'Status Breakdown'}</span>
              </h2>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                {metrics.resolutionRate}% {lang === 'bn' ? 'সম্পন্ন' : 'Resolved'}
              </span>
            </div>

            {/* Stacked Progress Bar */}
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden flex gap-px">
              {statusDistribution.map((seg) => {
                const pct = metrics.total > 0 ? (seg.count / metrics.total) * 100 : 0;
                if (pct <= 0) return null;
                return (
                  <div
                    key={seg.label}
                    style={{ width: `${pct}%` }}
                    className={`${seg.color} h-full transition-all first:rounded-l-full last:rounded-r-full`}
                    title={`${seg.label}: ${seg.count}`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {statusDistribution.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80"
                >
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${seg.color}`} />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span className="font-medium tabular-nums text-slate-900 dark:text-white ml-2">
                    {seg.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Categories */}
          <div className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3 shadow-saas-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Icon name="layers" className="w-3.5 h-3.5 text-slate-400" />
                <span>{lang === 'bn' ? 'ক্যাটাগরি অনুযায়ী অভিযোগ' : 'Reports by Category'}</span>
              </h2>
              <span className="text-[11px] text-slate-400 tabular-nums">{metrics.topCategories.length} categories</span>
            </div>

            <div className="space-y-2.5">
              {metrics.topCategories.map(([category, count]) => {
                const pct = Math.max(6, Math.round((count / metrics.total) * 100));
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200 font-medium truncate pr-2">
                        {category}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums text-[11px] shrink-0">
                        {count} ({Math.round((count / metrics.total) * 100)}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600/85 dark:bg-emerald-500/85 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* AI GOVERNANCE INSIGHT (Admin only, when backend returns it) */}
      {dashboard?.insight && (
        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-3.5 flex items-start gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-100/80 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5">
            <Icon name="sparkles" className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
              {lang === 'bn' ? 'এআই অগ্রাধিকার সারসংক্ষেপ' : 'Priority Summary'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {dashboard.insight}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
