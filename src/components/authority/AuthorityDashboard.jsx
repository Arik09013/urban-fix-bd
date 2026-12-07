import React from 'react';
import Icon from '../Icon';
import ErrorBoundary from '../ErrorBoundary';
import AuthorityOverview from './AuthorityOverview';
import ReportManagementTable from './ReportManagementTable';
import ReportDetailDrawer from './ReportDetailDrawer';
import WorkHistoryView from '../WorkHistoryView';
import AdminVerificationView from '../AdminVerificationView';
import EvidenceManagementView from '../EvidenceManagementView';
import { absoluteMediaUrl } from '../../lib/formatters';

export default function AuthorityDashboard({
  lang = 'en',
  authUser,
  adminView = 'reports',
  onChangeView,
  reports = [],
  filteredReports = [],
  reportCategories = [],
  dashboard = null,
  reportsLoading = false,
  reportsError = '',
  onRefreshData,
  searchQuery = '',
  onSearchChange,
  queueFilters,
  onQueueFiltersChange,
  onResetQueueFilters,
  operationDetail,
  operationLoading,
  operationError,
  onInspectIncident,
  onCloseIncident,
  onRetryIncident,
  nextOperationalStatus,
  onQuickStatusAdvance,
  onOfficerStatusUpdate,
  onOfficerProgressUpdate,
  onEvidenceUpload,
  onEditEvidenceNote,
  onAdminVerify,
  onReviewReport,
  offerForm,
  onOfferFormChange,
  onAssignContractor,
  onChangeOfferStatus,
  contractors = [],
  onApproveContractor,
  repairRequests = [],
  fundingBudgets = {},
  onFundingBudgetChange,
  onDecideRepair,
  onReleaseFunds,
  reportsTruncated = false,
  onSwitchAuthority,
  onLogout,
  showToast,
  renderMap,
}) {
  const isOfficer = authUser?.role === 'officer';
  const isAdmin = authUser?.role === 'admin';

  const pendingVerificationCount = reports.filter((r) =>
    ['Evidence Uploaded', 'Verification', 'Resolution Submitted'].includes(r.status)
  ).length;

  const primaryNav = isOfficer
    ? [
        { id: 'reports', icon: 'layout-dashboard', label: lang === 'bn' ? 'অভিযোগ ও ওভারভিউ' : 'Reports & Overview' },
        { id: 'history', icon: 'clock', label: lang === 'bn' ? 'কাজের ইতিহাস' : 'Work History' },
        { id: 'evidence', icon: 'camera', label: lang === 'bn' ? 'প্রমাণ ব্যবস্থাপনা' : 'Evidence Management' },
        { id: 'map', icon: 'map', label: lang === 'bn' ? 'মানচিত্র' : 'Incident Map' },
      ]
    : [
        { id: 'reports', icon: 'layout-dashboard', label: lang === 'bn' ? 'অভিযোগ ও ওভারভিউ' : 'Reports & Overview' },
        {
          id: 'verification',
          icon: 'shield-check',
          label: lang === 'bn' ? 'যাচাইকরণ কিউ' : 'Verification Queue',
          badge: pendingVerificationCount,
        },
        { id: 'history', icon: 'clock', label: lang === 'bn' ? 'কাজের ইতিহাস' : 'Work History' },
        { id: 'evidence', icon: 'camera', label: lang === 'bn' ? 'প্রমাণ ব্যবস্থাপনা' : 'Evidence Management' },
        { id: 'map', icon: 'map', label: lang === 'bn' ? 'মানচিত্র' : 'Incident Map' },
      ];

  const secondaryNav = isAdmin
    ? [
        { id: 'contractors', icon: 'hard-hat', label: lang === 'bn' ? 'ঠিকাদারবৃন্দ' : 'Contractors' },
        { id: 'funding', icon: 'hand-coins', label: lang === 'bn' ? 'যুব এসক্রো' : 'Community Escrow' },
        { id: 'whatsapp', icon: 'message-circle', label: lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp Intake' },
      ]
    : [];

  const handleQuickFilter = ({ state, severity }) => {
    onQueueFiltersChange({
      ...queueFilters,
      state: state === 'high_priority' ? 'unresolved' : state,
      severity: state === 'high_priority' ? 'all' : severity,
      highPriorityOnly: state === 'high_priority',
    });
    if (adminView !== 'reports') {
      onChangeView('reports');
    }
  };

  const displayedReports = queueFilters.highPriorityOnly
    ? filteredReports.filter((r) => ['Critical', 'High'].includes(r.severity) && r.status !== 'Resolved')
    : filteredReports;

  const isDetailOpen = Boolean(operationLoading || operationDetail || operationError);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* MOBILE / TABLET HORIZONTAL NAV */}
      <div className="lg:hidden mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[...primaryNav, ...secondaryNav].map((item) => {
          const active = adminView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id !== 'reports') onCloseIncident?.();
                onChangeView(item.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-saas-xs'
                  : 'bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon name={item.icon} className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                    active
                      ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                      : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* KINTSUGI DESKTOP SIDEBAR + CONTENT SHELL */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
        {/* LEFT SIDEBAR (DESKTOP) */}
        <aside className="hidden lg:flex flex-col sticky top-20 bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-saas-xs overflow-hidden">
          {/* Workspace Identity */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center text-xs font-semibold shrink-0">
                {isOfficer ? (authUser?.authority_id?.replace('AUTH-', '') || 'OF').slice(0, 3) : 'AD'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {authUser?.name || (isOfficer ? 'Authority Officer' : 'Administrator')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {isOfficer
                    ? authUser?.authority_id || 'Authority Scoped'
                    : 'Municipal Admin'}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <div className="p-2.5 space-y-5 flex-1">
            <nav aria-label="Authority dashboard sections" className="space-y-0.5">
              <div className="px-2.5 pb-1.5 pt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {lang === 'bn' ? 'প্রধান কার্যক্রম' : 'Workspace'}
              </div>
              {primaryNav.map((item) => {
                const active = adminView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id !== 'reports') onCloseIncident?.();
                      onChangeView(item.id);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white font-medium'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200 font-normal'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon
                        name={item.icon}
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {secondaryNav.length > 0 && (
              <nav aria-label="Administrative operations" className="space-y-0.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {lang === 'bn' ? 'অতিরিক্ত পরিচালনা' : 'Operations'}
                </div>
                {secondaryNav.map((item) => {
                  const active = adminView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onCloseIncident?.();
                        onChangeView(item.id);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-[13px] flex items-center gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white font-medium'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200 font-normal'
                      }`}
                    >
                      <Icon
                        name={item.icon}
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Sidebar Footer Status */}
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-[#0D111A]/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{lang === 'bn' ? 'সেশন সক্রিয়' : 'Session active'}</span>
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {isOfficer ? 'Officer' : 'Admin'}
            </span>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="min-w-0 space-y-6">
          {/* SERENE SINGLE PAGE HEADER BAR (ALL VIEWPORTS) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight truncate">
                  {isOfficer
                    ? `${authUser.name} Workspace`
                    : lang === 'bn'
                    ? 'পৌর কর্তৃপক্ষ ড্যাশবোর্ড'
                    : 'Authority Command Dashboard'}
                </h1>
                {isOfficer && authUser?.authority_id && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Authority Scoped ({authUser.authority_id})</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isOfficer
                  ? authUser.department || 'Assigned Municipal Operations'
                  : lang === 'bn'
                  ? 'অভিযোগ পর্যালোচনা, কাজের অগ্রগতি এবং প্রমাণ যাচাইকরণ পরিচালনা করুন।'
                  : 'Manage assigned reports, update statuses, upload field evidence, and verify resolutions.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onRefreshData?.()}
                className="px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#111622] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-saas-xs"
              >
                <Icon name="refresh-cw" className={`w-3.5 h-3.5 ${reportsLoading ? 'animate-spin text-emerald-600' : 'text-slate-400'}`} />
                <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                data-testid="switch-authority-btn"
                onClick={() => onSwitchAuthority?.()}
                className="px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#111622] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-saas-xs"
              >
                <Icon name="users" className="w-3.5 h-3.5 text-slate-400" />
                <span>{lang === 'bn' ? 'কর্তৃপক্ষ পরিবর্তন' : 'Switch Authority'}</span>
              </button>
              <button
                type="button"
                data-testid="officer-logout-btn"
                onClick={() => onLogout?.()}
                className="px-3 py-1.5 rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100/70 dark:hover:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Icon name="log-out" className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'লগআউট' : 'Log Out'}</span>
              </button>
            </div>
          </div>
          <ErrorBoundary
            resetKey={`${adminView}-${authUser?.user_id || authUser?.username || 'anon'}-${operationDetail?.complaint?.id || ''}`}
            title={lang === 'bn' ? 'ড্যাশবোর্ড সেকশন ত্রুটি' : 'Dashboard Section Error'}
            onReset={() => onRefreshData?.()}
          >
            {/* 1. REPORTS & OVERVIEW (DEFAULT) */}
            {(adminView === 'reports' || adminView === 'overview') && (
              <div className="space-y-6">
                {isDetailOpen ? (
                  <ReportDetailDrawer
                    detail={operationDetail}
                    loading={operationLoading}
                    error={operationError}
                    onRetry={onRetryIncident}
                    onClose={onCloseIncident}
                    authUser={authUser}
                    lang={lang}
                    onStatusUpdate={onOfficerStatusUpdate}
                    onAddRemark={onOfficerProgressUpdate}
                    onUploadEvidence={onEvidenceUpload}
                    onEditEvidenceNote={onEditEvidenceNote}
                    onAdminVerify={onAdminVerify}
                    onOpenReviewDialog={onReviewReport}
                    offerForm={offerForm}
                    onOfferFormChange={onOfferFormChange}
                    onAssignContractor={onAssignContractor}
                    onChangeOfferStatus={onChangeOfferStatus}
                  />
                ) : (
                  <>
                    <AuthorityOverview
                      reports={reports}
                      dashboard={dashboard}
                      lang={lang}
                      onQuickFilter={handleQuickFilter}
                      activeStateFilter={queueFilters.highPriorityOnly ? 'high_priority' : queueFilters.state}
                      activeSeverityFilter={queueFilters.severity}
                    />
                    <ReportManagementTable
                      reports={displayedReports}
                      totalCount={reports.length}
                      categories={reportCategories}
                      searchQuery={searchQuery}
                      onSearchChange={onSearchChange}
                      filters={queueFilters}
                      onFilterChange={(next) =>
                        onQueueFiltersChange({ ...next, highPriorityOnly: false })
                      }
                      onResetFilters={onResetQueueFilters}
                      authUser={authUser}
                      lang={lang}
                      loading={reportsLoading}
                      error={reportsError}
                      onRetry={onRefreshData}
                      nextOperationalStatus={nextOperationalStatus}
                      onQuickStatusAdvance={onQuickStatusAdvance}
                      onOpenReport={onInspectIncident}
                      onReviewReport={onReviewReport}
                      selectedReportId={operationDetail?.complaint?.id || null}
                    />
                  </>
                )}
              </div>
            )}

            {/* 2. VERIFICATION QUEUE (ADMIN) */}
            {adminView === 'verification' && isAdmin && (
              <AdminVerificationView
                lang={lang}
                authUser={authUser}
                onSelectComplaint={(item) => onInspectIncident(item)}
                onRefreshData={() => onRefreshData?.()}
                showToast={showToast}
              />
            )}

            {/* 3. WORK HISTORY */}
            {adminView === 'history' && (
              <WorkHistoryView
                lang={lang}
                authUser={authUser}
                onSelectComplaint={(item) => onInspectIncident(item)}
                showToast={showToast}
              />
            )}

            {/* 4. EVIDENCE MANAGEMENT */}
            {adminView === 'evidence' && (
              <EvidenceManagementView
                lang={lang}
                authUser={authUser}
                onRefreshData={() => onRefreshData?.()}
                showToast={showToast}
              />
            )}

            {/* 5. INCIDENT MAP */}
            {adminView === 'map' && (
              <div className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-saas-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {lang === 'bn' ? 'অভিযোগের মানচিত্র' : 'Incident Map'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {filteredReports.filter((r) => Number.isFinite(r.coordinates?.lat)).length}{' '}
                      mapped reports
                    </p>
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                  {renderMap?.(filteredReports, reportsTruncated)}
                </div>
              </div>
            )}

            {/* 6. CONTRACTORS (ADMIN) */}
            {adminView === 'contractors' && isAdmin && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-saas-xs">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'ঠিকাদার ব্যবস্থাপনা' : 'Contractor Approvals'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Review and approve registered municipal service contractors.
                  </p>
                </div>
                {contractors.length === 0 ? (
                  <div className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500 shadow-saas-xs">
                    No registered contractors found.
                  </div>
                ) : (
                  contractors.map((contractor) => (
                    <div
                      key={contractor.contractor_id}
                      className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-saas-xs"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-400">
                          {contractor.contractor_id}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {contractor.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {contractor.service_area} · {(contractor.skills || []).join(', ') || 'General Works'} ·{' '}
                          {contractor.approval_status || (contractor.verified ? 'Approved' : 'Pending Approval')}
                        </div>
                      </div>
                      {!contractor.verified && (
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onApproveContractor?.(contractor, false)}
                            className="px-3.5 py-2 rounded-lg border border-red-200/80 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveContractor?.(contractor, true)}
                            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 7. COMMUNITY ESCROW (ADMIN) */}
            {adminView === 'funding' && isAdmin && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Community Repair Escrow
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Review neighborhood repair plans, approve escrow budgets, and release funds upon verified completion.
                  </p>
                </div>
                {repairRequests.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
                    No community funding requests awaiting review.
                  </div>
                ) : (
                  repairRequests.map((req) => (
                    <div
                      key={req.request_id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid lg:grid-cols-[1fr_280px] gap-6"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {req.request_id}
                          </span>
                          <span className="text-xs font-mono text-slate-400">{req.complaint_id}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            {req.status}
                          </span>
                        </div>
                        <div className="text-base font-bold text-slate-900 dark:text-white">
                          {req.applicant_name} · BDT {Number(req.estimated_price).toLocaleString()}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-3 rounded-lg leading-relaxed">
                          {req.plan}
                        </p>
                        {req.proof && (
                          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                            <img
                              src={absoluteMediaUrl(req.proof.after_image_url)}
                              alt="Completion proof"
                              className="w-20 h-16 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                            />
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                                Completion photo submitted
                              </div>
                              <div className="mt-0.5">{req.proof.completion_note}</div>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                          <div className="text-[11px] font-semibold uppercase text-slate-400">Escrow Status</div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                            {req.funds_status}
                          </div>
                          {req.approved_budget && (
                            <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                              BDT {Number(req.approved_budget).toLocaleString()}
                            </div>
                          )}
                        </div>
                        {req.status === 'Pending Admin Review' && (
                          <>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                              Approved Amount (BDT)
                              <input
                                type="number"
                                value={fundingBudgets[req.request_id] ?? req.estimated_price}
                                onChange={(e) =>
                                  onFundingBudgetChange?.({
                                    ...fundingBudgets,
                                    [req.request_id]: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-mono"
                              />
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => onDecideRepair?.(req, false)}
                                className="py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => onDecideRepair?.(req, true)}
                                className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Reserve Escrow
                              </button>
                            </div>
                          </>
                        )}
                        {req.status === 'Proof Submitted - Awaiting Verification' && (
                          <button
                            type="button"
                            onClick={() => onReleaseFunds?.(req)}
                            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Verify Proof & Release Funds
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 8. WHATSAPP INTAKE (ADMIN) */}
            {adminView === 'whatsapp' && isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    label: lang === 'bn' ? 'মোট হোয়াটসঅ্যাপ অভিযোগ' : 'WhatsApp Reports',
                    value: reports.filter((r) => r.channel === 'WhatsApp').length,
                    desc: 'Reports received via the WhatsApp intake gateway.',
                    icon: 'message-square',
                  },
                  {
                    label: lang === 'bn' ? 'অপেক্ষমাণ ট্রায়াজ' : 'Pending Triage',
                    value: reports.filter((r) => r.channel === 'WhatsApp' && r.status !== 'Resolved').length,
                    desc: 'Open WhatsApp incidents awaiting municipal action.',
                    icon: 'clock',
                  },
                  {
                    label: lang === 'bn' ? 'সমাধানকৃত' : 'Resolved via Bot',
                    value: reports.filter((r) => r.channel === 'WhatsApp' && r.status === 'Resolved').length,
                    desc: 'Verified and closed WhatsApp-originated reports.',
                    icon: 'check-circle-2',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {stat.label}
                      </span>
                      <Icon name={stat.icon} className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {stat.value}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stat.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
