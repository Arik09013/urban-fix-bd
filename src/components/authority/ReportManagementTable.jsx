import React from 'react';
import Icon from '../Icon';
import { formatDate, formatLocation, getSeverityDisplay, getStatusDisplay } from '../../lib/formatters';
import { EmptyState, ErrorBanner, LoadingState } from '../StateFeedback';

export default function ReportManagementTable({
  reports = [],
  totalCount = 0,
  categories = [],
  searchQuery = '',
  onSearchChange,
  filters,
  onFilterChange,
  onResetFilters,
  authUser,
  lang = 'en',
  loading = false,
  error = '',
  onRetry,
  nextOperationalStatus,
  onQuickStatusAdvance,
  onOpenReport,
  onReviewReport,
  selectedReportId = null,
}) {
  const statusTabs = [
    { id: 'unresolved', label: lang === 'bn' ? 'সক্রিয়' : 'Active' },
    { id: 'pending', label: lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending' },
    { id: 'under_review', label: lang === 'bn' ? 'পর্যালোচনাধীন' : 'Under Review' },
    { id: 'in_progress', label: lang === 'bn' ? 'চলমান' : 'In Progress' },
    { id: 'resolved', label: lang === 'bn' ? 'সমাধানকৃত' : 'Resolved' },
    { id: 'rejected', label: lang === 'bn' ? 'প্রত্যাখ্যাত' : 'Rejected' },
    { id: 'all', label: lang === 'bn' ? 'সব' : 'All' },
  ];

  const hasActiveFilters =
    Boolean(searchQuery) ||
    filters.state !== 'unresolved' ||
    filters.category !== 'all' ||
    filters.severity !== 'all' ||
    filters.days !== 'all';

  return (
    <section
      aria-label="Report Management"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden"
    >
      {/* HEADER & FILTER TOOLBAR */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'bn' ? 'অভিযোগ ব্যবস্থাপনা' : 'Report Management'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'bn'
                ? `মোট ${totalCount}টির মধ্যে ${reports.length}টি অভিযোগ প্রদর্শিত হচ্ছে`
                : `Showing ${reports.length} of ${totalCount} assigned reports`}
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="self-start sm:self-auto text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
            </button>
          )}
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {statusTabs.map((tab) => {
            const active = filters.state === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange({ ...filters, state: tab.id })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Secondary Selects */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Icon name="search" className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search reports"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={lang === 'bn' ? 'আইডি, এলাকা বা ধরন খুঁজুন…' : 'Search by ID, location, or category…'}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="all">{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All categories'}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => onFilterChange({ ...filters, severity: e.target.value })}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="all">{lang === 'bn' ? 'সকল তীব্রতা' : 'All severities'}</option>
            {['Critical', 'High', 'Medium', 'Low'].map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort reports"
            value={filters.sort}
            onChange={(e) => onFilterChange({ ...filters, sort: e.target.value })}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          >
            <option value="priority">{lang === 'bn' ? 'সর্বোচ্চ অগ্রাধিকার' : 'Sort: Highest Priority'}</option>
            <option value="newest">{lang === 'bn' ? 'নতুন আগে' : 'Sort: Newest First'}</option>
            <option value="oldest">{lang === 'bn' ? 'পুরোনো আগে' : 'Sort: Oldest First'}</option>
          </select>
        </div>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <ErrorBanner
            title={lang === 'bn' ? 'অভিযোগ লোড করা যায়নি' : 'Failed to load reports'}
            message={error}
            onRetry={onRetry}
          />
        </div>
      )}

      {/* BODY */}
      {loading && reports.length === 0 ? (
        <LoadingState message={lang === 'bn' ? 'অভিযোগ তালিকা লোড হচ্ছে…' : 'Loading assigned reports…'} />
      ) : reports.length === 0 ? (
        <EmptyState
          icon="inbox"
          title={lang === 'bn' ? 'কোনো অভিযোগ পাওয়া যায়নি' : 'No matching reports'}
          description={
            lang === 'bn'
              ? 'বর্তমান ফিল্টার অনুযায়ী কোনো অভিযোগ নেই। ফিল্টার পরিবর্তন করে দেখুন।'
              : 'No reports match the current filters. Try adjusting or resetting your filter criteria.'
          }
          action={
            hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'সকল ফিল্টার রিসেট করুন' : 'Reset all filters'}
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse block md:table">
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">{lang === 'bn' ? 'রিপোর্ট আইডি' : 'Report ID'}</th>
                <th className="py-3 px-4">{lang === 'bn' ? 'ধরন ও বিবরণ' : 'Category'}</th>
                <th className="py-3 px-4">{lang === 'bn' ? 'অবস্থান' : 'Location'}</th>
                <th className="py-3 px-4">{lang === 'bn' ? 'তীব্রতা' : 'Severity'}</th>
                <th className="py-3 px-4">{lang === 'bn' ? 'তারিখ' : 'Submitted'}</th>
                <th className="py-3 px-4">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="py-3 px-4 text-right">{lang === 'bn' ? 'পদক্ষেপ' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {reports.map((item) => {
                const statusInfo = getStatusDisplay(item.status, item);
                const sevInfo = getSeverityDisplay(item.severity);
                const nextStep = nextOperationalStatus?.(item);
                const needsHumanReview =
                  (item.needs_review && item.review_type === 'routing_uncertain') ||
                  item.status === 'Needs Review';
                const isSelected = selectedReportId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`block md:table-row p-4 md:p-0 space-y-2.5 md:space-y-0 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="flex md:table-cell items-center justify-between md:py-3.5 md:px-4 align-middle whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenReport(item)}
                        className="font-mono font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        {item.id}
                      </button>
                      <span className="md:hidden text-[11px] font-mono text-slate-400">
                        {formatDate(item.submittedAt || item.created_at || item.reportedAt, lang, false)}
                      </span>
                    </td>
                    <td className="block md:table-cell md:py-3.5 md:px-4 align-middle md:max-w-[240px]">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {item.category || 'Civic Issue'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.title || item.description}
                      </div>
                    </td>
                    <td className="block md:table-cell md:py-3.5 md:px-4 align-middle md:max-w-[190px]">
                      <div className="text-slate-700 dark:text-slate-300 truncate flex items-center gap-1">
                        <Icon name="map-pin" className="w-3.5 h-3.5 text-emerald-600 shrink-0 md:hidden" />
                        <span className="truncate">{formatLocation(item.location)}</span>
                      </div>
                      {item.assigned_authority?.short_code && (
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                          {item.assigned_authority.short_code}
                        </div>
                      )}
                    </td>
                    <td className="inline-block md:table-cell mr-2 md:mr-0 md:py-3.5 md:px-4 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${sevInfo.badgeClass}`}
                      >
                        {sevInfo.label}
                      </span>
                    </td>
                    <td className="hidden md:table-cell py-3.5 px-4 align-middle whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      {formatDate(item.submittedAt || item.created_at || item.reportedAt, lang, false)}
                    </td>
                    <td className="inline-block md:table-cell md:py-3.5 md:px-4 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusInfo.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                        <span>{statusInfo.label}</span>
                      </span>
                    </td>
                    <td className="block md:table-cell pt-2 md:pt-0 md:py-3.5 md:px-4 align-middle md:text-right whitespace-nowrap">
                      <div className="flex md:inline-flex items-center justify-end gap-1.5">
                        {needsHumanReview && authUser?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => onReviewReport?.(item)}
                            className="flex-1 md:flex-none px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs transition-colors cursor-pointer"
                          >
                            {lang === 'bn' ? 'পর্যালোচনা' : 'Review AI'}
                          </button>
                        )}
                        {nextStep && !needsHumanReview && (
                          <button
                            type="button"
                            onClick={() => onQuickStatusAdvance?.(item, nextStep)}
                            className="flex-1 md:flex-none px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                          >
                            {nextStep === 'Acknowledged'
                              ? lang === 'bn' ? 'গ্রহণ করুন' : 'Acknowledge'
                              : nextStep === 'In Progress'
                              ? lang === 'bn' ? 'কাজ শুরু' : 'Start Work'
                              : `→ ${nextStep}`}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`open-report-${item.id}`}
                          onClick={() => onOpenReport(item)}
                          className="flex-1 md:flex-none px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                        >
                          {lang === 'bn' ? 'বিস্তারিত' : 'Manage'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
