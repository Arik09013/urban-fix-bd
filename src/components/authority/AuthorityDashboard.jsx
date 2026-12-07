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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* WORKSPACE TOP BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{isOfficer ? 'Authority Officer' : 'Municipal Administrator'}</span>
            </span>
            {isOfficer && authUser?.authority_id && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                Authority Scoped ({authUser.authority_id})
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
            {isOfficer
              ? `${authUser.name} Workspace`
              : lang === 'bn'
              ? 'পৌর কর্তৃপক্ষ ড্যাশবোর্ড'
              : 'Authority Command Dashboard'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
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
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Icon name="refresh-cw" className={`w-3.5 h-3.5 ${reportsLoading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            data-testid="switch-authority-btn"
            onClick={() => onSwitchAuthority?.()}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Icon name="users" className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'কর্তৃপক্ষ পরিবর্তন' : 'Switch Authority'}</span>
          </button>
          <button
            type="button"
            data-testid="officer-logout-btn"
            onClick={() => onLogout?.()}
            className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Icon name="log-out" className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'লগআউট' : 'Log Out'}</span>
          </button>
        </div>
      </div>

      {/* MOBILE / TABLET HORIZONTAL NAV */}
      <div className="lg:hidden mb-5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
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
              className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon name={item.icon} className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active ? 'bg-emerald-700 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* DESKTOP SIDEBAR + CONTENT SHELL */}
      <div className="grid grid-cols-1 lg:grid-cols-[232px_1fr] gap-6 items-start">
        {/* LEFT SIDEBAR (DESKTOP) */}
        <aside className="hidden lg:block sticky top-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-5 shadow-xs">
          <nav aria-label="Authority dashboard sections" className="space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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
                  className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon name={item.icon} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {secondaryNav.length > 0 && (
            <nav aria-label="Administrative operations" className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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
                    className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <Icon name={item.icon} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="min-w-0 space-y-6">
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
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {lang === 'bn' ? 'অভিযোগের মানচিত্র' : 'Incident Map'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {filteredReports.filter((r) => Number.isFinite(r.coordinates?.lat)).length}{' '}
                      mapped reports
                    </p>
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  {renderMap?.(filteredReports, reportsTruncated)}
                </div>
              </div>
            )}

            {/* 6. CONTRACTORS (ADMIN) */}
            {adminView === 'contractors' && isAdmin && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'ঠিকাদার ব্যবস্থাপনা' : 'Contractor Approvals'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Review and approve registered municipal service contractors.
                  </p>
                </div>
                {contractors.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
                    No registered contractors found.
                  </div>
                ) : (
                  contractors.map((contractor) => (
                    <div
                      key={contractor.contractor_id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {contractor.contractor_id}
                        </div>
                        <div className="text-base font-bold text-slate-900 dark:text-white">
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
                            className="px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveContractor?.(contractor, true)}
                            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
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
