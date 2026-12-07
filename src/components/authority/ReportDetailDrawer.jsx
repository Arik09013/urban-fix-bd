import React, { useState } from 'react';
import Icon from '../Icon';
import InteractiveBeforeAfter from '../InteractiveBeforeAfter';
import {
  absoluteMediaUrl,
  formatDate,
  formatLocation,
  getSeverityDisplay,
  getStatusDisplay,
} from '../../lib/formatters';
import { LoadingState, ErrorBanner } from '../StateFeedback';

export default function ReportDetailDrawer({
  detail,
  loading = false,
  error = '',
  onRetry,
  onClose,
  authUser,
  lang = 'en',
  onStatusUpdate,
  onAddRemark,
  onUploadEvidence,
  onEditEvidenceNote,
  onAdminVerify,
  onOpenReviewDialog,
  offerForm,
  onOfferFormChange,
  onAssignContractor,
  onChangeOfferStatus,
}) {
  const [remark, setRemark] = useState('');
  const [remarkBusy, setRemarkBusy] = useState(false);

  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceNote, setEvidenceNote] = useState('');
  const [evidenceBusy, setEvidenceBusy] = useState(false);

  const [editingNote, setEditingNote] = useState(false);
  const [editedNote, setEditedNote] = useState('');
  const [editNoteBusy, setEditNoteBusy] = useState(false);

  const [verifyMode, setVerifyMode] = useState(null); // 'approve' | 'reject' | null
  const [verifyNote, setVerifyNote] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);

  const [statusBusy, setStatusBusy] = useState(false);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
          >
            <Icon name="arrow-left" className="w-4 h-4" />
            <span>{lang === 'bn' ? 'তালিকায় ফিরুন' : 'Back to Reports'}</span>
          </button>
        </div>
        <LoadingState message={lang === 'bn' ? 'অভিযোগের বিস্তারিত লোড হচ্ছে…' : 'Loading report details…'} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
        >
          <Icon name="arrow-left" className="w-4 h-4" />
          <span>{lang === 'bn' ? 'তালিকায় ফিরুন' : 'Back to Reports'}</span>
        </button>
        <ErrorBanner title="Could not load report details" message={error} onRetry={onRetry} />
      </div>
    );
  }

  const complaint = detail?.complaint;
  if (!complaint) return null;

  const statusInfo = getStatusDisplay(complaint.status, complaint);
  const sevInfo = getSeverityDisplay(complaint.severity);
  const timeline = Array.isArray(complaint.timeline) ? complaint.timeline : [];
  const contractorMatches = Array.isArray(detail.contractor_matches) ? detail.contractor_matches : [];
  const offers = Array.isArray(detail.offers) ? detail.offers : [];
  const riskSignals = Array.isArray(detail.risk_signals) ? detail.risk_signals : [];
  const evidenceVersions = Array.isArray(complaint.evidence_versions) ? complaint.evidence_versions : [];
  const currentCompletionNote =
    complaint.resolution_evidence?.completion_note ||
    complaint.completion_notes ||
    complaint.completion_description ||
    '';

  const isAdmin = authUser?.role === 'admin';
  const canAcknowledge =
    ['Submitted', 'Assigned'].includes(complaint.status) &&
    complaint.assigned_authority?.routing_status === 'assigned';
  const canStartWork = complaint.status === 'Acknowledged';
  const isReopened = complaint.status === 'Reopened - Needs Review';
  const isRejected = complaint.status === 'Rejected';
  const isResolved = complaint.status === 'Resolved' || Boolean(complaint.admin_verified);
  const canUploadEvidence = ['In Progress', 'Resolution Submitted', 'Evidence Uploaded', 'Rejected'].includes(
    complaint.status
  );
  const canAddRemark = !['Resolved', 'Rejected'].includes(complaint.status);
  const hasEvidence = Boolean(
    complaint.afterImage || complaint.resolution_evidence || evidenceVersions.length > 0
  );
  const canAdminVerify = isAdmin && hasEvidence && !isResolved;
  const canEditNote = hasEvidence && !(complaint.status === 'Resolved' && complaint.admin_verified);
  const needsHumanReview =
    (complaint.needs_review && complaint.review_type === 'routing_uncertain') ||
    complaint.status === 'Needs Review';

  const runStatus = async (status, note) => {
    setStatusBusy(true);
    try {
      await onStatusUpdate?.(complaint.id, status, note);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleRemarkSubmit = async (e) => {
    e.preventDefault();
    if (!remark.trim()) return;
    setRemarkBusy(true);
    try {
      const ok = await onAddRemark?.(complaint.id, remark.trim());
      if (ok !== false) setRemark('');
    } finally {
      setRemarkBusy(false);
    }
  };

  const handleEvidenceSubmit = async (e) => {
    e.preventDefault();
    if (!evidenceFile || !evidenceNote.trim()) return;
    setEvidenceBusy(true);
    try {
      const ok = await onUploadEvidence?.(complaint.id, evidenceFile, evidenceNote.trim());
      if (ok !== false) {
        setEvidenceFile(null);
        setEvidenceNote('');
      }
    } finally {
      setEvidenceBusy(false);
    }
  };

  const handleSaveEditedNote = async () => {
    if (!editedNote.trim()) return;
    setEditNoteBusy(true);
    try {
      const ok = await onEditEvidenceNote?.(complaint.id, editedNote.trim());
      if (ok !== false) setEditingNote(false);
    } finally {
      setEditNoteBusy(false);
    }
  };

  const handleAdminVerifySubmit = async () => {
    if (!verifyMode) return;
    if (verifyMode === 'reject' && verifyNote.trim().length < 3) return;
    setVerifyBusy(true);
    try {
      const ok = await onAdminVerify?.(complaint.id, verifyMode, verifyNote.trim());
      if (ok !== false) {
        setVerifyMode(null);
        setVerifyNote('');
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <div
      data-testid="report-detail-view"
      className="bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-saas-xs overflow-hidden"
    >
      {/* TOP BAR */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/90 bg-[#F9FAFB] dark:bg-[#0D111A]/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-[#111622] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0 shadow-saas-xs"
          >
            <Icon name="arrow-left" className="w-3.5 h-3.5 text-slate-400" />
            <span>{lang === 'bn' ? 'তালিকায় ফিরুন' : 'Back to Reports'}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-mono font-semibold text-xs text-emerald-700 dark:text-emerald-400">
              {complaint.id}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${statusInfo.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
              <span>{statusInfo.label}</span>
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${sevInfo.badgeClass}`}
            >
              {sevInfo.label}
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {lang === 'bn' ? 'জমার তারিখ: ' : 'Submitted: '}
          {formatDate(complaint.submittedAt || complaint.created_at || complaint.reportedAt, lang)}
        </div>
      </div>

      {/* MAIN 2-COLUMN BODY */}
      <div className="p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
        {/* LEFT COLUMN: REPORT CONTEXT, VISUALS, AI CLASSIFICATION & HISTORY */}
        <div className="space-y-6 min-w-0">
          {/* Title & Location */}
          <div>
            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {complaint.category}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5 break-words">
              {complaint.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="map-pin" className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{formatLocation(complaint.location)}</span>
              </span>
              {complaint.assigned_authority?.authority_name && (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="building-2" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {complaint.assigned_authority.authority_name}
                    {complaint.assigned_authority.department
                      ? ` · ${complaint.assigned_authority.department}`
                      : ''}
                  </span>
                </span>
              )}
              {complaint.priority_score != null && (
                <span className="font-mono text-slate-600 dark:text-slate-300 font-semibold">
                  Priority: {complaint.priority_score}/100
                </span>
              )}
            </div>
          </div>

          {/* Visual Evidence (Citizen Photo or Before/After Comparison) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {complaint.afterImage
                  ? lang === 'bn' ? 'আগের ও পরের প্রমাণ' : 'Before & After Evidence'
                  : lang === 'bn' ? 'নাগরিকের জমা দেওয়া ছবি' : 'Citizen-Submitted Photo'}
              </h3>
              {complaint.afterImage && (
                <a
                  href={complaint.afterImage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>Open resolution photo</span>
                  <Icon name="external-link" className="w-3 h-3" />
                </a>
              )}
            </div>
            {complaint.afterImage ? (
              <InteractiveBeforeAfter
                beforeImage={complaint.beforeImage}
                afterImage={complaint.afterImage}
                altBefore="Citizen reported issue"
                altAfter="Submitted resolution evidence"
              />
            ) : complaint.beforeImage ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 max-h-80">
                <img
                  src={complaint.beforeImage}
                  alt="Citizen submitted evidence"
                  className="w-full h-72 object-cover"
                />
              </div>
            ) : (
              <div className="h-44 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 flex flex-col items-center justify-center text-xs text-slate-400 gap-1.5">
                <Icon name="image-off" className="w-6 h-6" />
                <span>No photo evidence attached</span>
              </div>
            )}
          </div>

          {/* Citizen Description & AI Classification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'নাগরিকের বিবরণ' : 'Citizen Report Description'}
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {complaint.description || complaint.title}
              </p>
              {Number.isFinite(complaint.coordinates?.lat) &&
                Number.isFinite(complaint.coordinates?.lng) && (
                  <div className="text-[11px] font-mono text-slate-500 pt-1">
                    GPS: {Number(complaint.coordinates.lat).toFixed(5)},{' '}
                    {Number(complaint.coordinates.lng).toFixed(5)}
                  </div>
                )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <Icon name="sparkles" className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'এআই বিশ্লেষণ' : 'AI Classification'}</span>
                </span>
                {complaint.confidence && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {complaint.confidence}
                  </span>
                )}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {complaint.ai_category || complaint.category} · {complaint.ai_severity || complaint.severity}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {complaint.summary || complaint.ai_reasoning || 'Automated triage completed.'}
              </p>
              {riskSignals.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {riskSignals.map((sig) => (
                    <span
                      key={sig}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Existing Verification Info & Completion Note */}
          {(hasEvidence || complaint.citizen_verification || complaint.admin_verification || complaint.rejection_reason) && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Icon name="shield-check" className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'bn' ? 'যাচাইকরণ ও প্রমাণের তথ্য' : 'Verification & Resolution Info'}</span>
                </h3>
                {canEditNote && !editingNote && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditedNote(currentCompletionNote);
                      setEditingNote(true);
                    }}
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Edit completion note
                  </button>
                )}
              </div>

              {complaint.rejection_reason && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
                  <strong className="font-semibold">Correction required: </strong>
                  {complaint.rejection_reason}
                </div>
              )}

              {complaint.citizen_verification && (
                <div
                  className={`p-3 rounded-lg border text-xs ${
                    complaint.citizen_verification.fixed
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <strong className="font-semibold">
                    Citizen Verification ({complaint.citizen_verification.outcome || (complaint.citizen_verification.fixed ? 'fixed' : 'disputed')}):{' '}
                  </strong>
                  {complaint.citizen_verification.note || 'Recorded.'}
                </div>
              )}

              {complaint.admin_verification && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
                  <strong className="font-semibold">
                    Admin Verification ({complaint.admin_verification.action}):{' '}
                  </strong>
                  {complaint.admin_verification.note || 'Recorded.'}
                </div>
              )}

              {editingNote ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={editedNote}
                    onChange={(e) => setEditedNote(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingNote(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={editNoteBusy || !editedNote.trim()}
                      onClick={handleSaveEditedNote}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {editNoteBusy ? 'Saving…' : 'Save Note'}
                    </button>
                  </div>
                </div>
              ) : currentCompletionNote ? (
                <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Field Completion Note
                  </span>
                  {currentCompletionNote}
                </div>
              ) : null}

              {evidenceVersions.length > 0 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {evidenceVersions.length} evidence version{evidenceVersions.length > 1 ? 's' : ''} recorded
                </div>
              )}
            </div>
          )}

          {/* Report History Timeline */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Icon name="clock" className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'bn' ? 'অভিযোগের ইতিহাস' : 'Report History'}</span>
            </h3>
            {timeline.length === 0 ? (
              <p className="text-xs text-slate-400">No status history recorded yet.</p>
            ) : (
              <ol className="relative pl-5 space-y-4 before:absolute before:left-1.5 before:top-1.5 before:bottom-1.5 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                {timeline.map((entry, idx) => (
                  <li key={idx} className="relative">
                    <span
                      className={`absolute -left-5 top-1 w-2.5 h-2.5 rounded-full border ${
                        entry.done
                          ? 'bg-emerald-600 border-emerald-600'
                          : 'bg-white dark:bg-[#111622] border-slate-300 dark:border-slate-600'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {entry.step}
                      </span>
                      {entry.time && (
                        <span className="text-[11px] font-mono text-slate-400">{entry.time}</span>
                      )}
                    </div>
                    {entry.note && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {entry.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: QUICK ACTIONS & EVIDENCE SUBMISSION */}
        <aside className="space-y-4" data-testid="officer-workflow-controls">
          {/* Recommended Action Callout */}
          {detail.recommended_action && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white mb-0.5">
                {lang === 'bn' ? 'পরবর্তী সুপারিশকৃত পদক্ষেপ' : 'Recommended Next Step'}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {detail.recommended_action}
              </p>
            </div>
          )}

          {/* QUICK ACTIONS CARD */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'bn' ? 'দ্রুত পদক্ষেপ' : 'Quick Actions'}
            </h3>

            {/* Admin AI Review / Override */}
            {isAdmin && !isResolved && !isRejected && (
              <button
                type="button"
                onClick={() => onOpenReviewDialog?.(complaint)}
                className={`w-full py-2.5 px-3.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  needsHumanReview
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Icon name="user-check" className="w-4 h-4" />
                <span>
                  {needsHumanReview
                    ? 'Review & Confirm Classification'
                    : 'Override Classification / Routing'}
                </span>
              </button>
            )}

            {/* Acknowledge */}
            {canAcknowledge && (
              <button
                type="button"
                disabled={statusBusy}
                onClick={() =>
                  runStatus('Acknowledged', 'Officer acknowledged report and scheduled inspection.')
                }
                className="w-full py-2.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="check" className="w-4 h-4" />
                <span>{statusBusy ? 'Updating…' : 'Acknowledge Report'}</span>
              </button>
            )}

            {/* Reopened actions */}
            {isReopened && (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={statusBusy}
                  onClick={() =>
                    runStatus('Acknowledged', 'Officer acknowledged citizen dispute and scheduled reinspection.')
                  }
                  className="w-full py-2.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="check" className="w-4 h-4" />
                  <span>Acknowledge Reinspection</span>
                </button>
                <button
                  type="button"
                  disabled={statusBusy}
                  onClick={() =>
                    runStatus('In Progress', 'Field crew deployed to address citizen dispute.')
                  }
                  className="w-full py-2.5 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="play" className="w-4 h-4" />
                  <span>Resume Field Work</span>
                </button>
              </div>
            )}

            {/* Start Work */}
            {(canStartWork || isRejected) && (
              <button
                type="button"
                disabled={statusBusy}
                onClick={() =>
                  runStatus(
                    'In Progress',
                    isRejected
                      ? 'Field crew resumed work to address admin rejection feedback.'
                      : 'Field maintenance team deployed to site.'
                  )
                }
                className="w-full py-2.5 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="play" className="w-4 h-4" />
                <span>{isRejected ? 'Resume Corrective Work' : 'Start Field Work'}</span>
              </button>
            )}

            {/* Admin Approve / Reject Evidence (Mark as Resolved) */}
            {canAdminVerify && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Admin Final Verification
                </div>
                {verifyMode ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={verifyNote}
                      onChange={(e) => setVerifyNote(e.target.value)}
                      placeholder={
                        verifyMode === 'reject'
                          ? 'Required: explain what must be corrected...'
                          : 'Optional approval remarks...'
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyMode(null);
                          setVerifyNote('');
                        }}
                        className="flex-1 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={verifyBusy || (verifyMode === 'reject' && verifyNote.trim().length < 3)}
                        onClick={handleAdminVerifySubmit}
                        className={`flex-1 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-40 cursor-pointer ${
                          verifyMode === 'approve'
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-red-600 hover:bg-red-700'
                        }`}
                      >
                        {verifyBusy
                          ? 'Submitting…'
                          : verifyMode === 'approve'
                          ? 'Confirm Resolved'
                          : 'Confirm Reject'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVerifyMode('approve')}
                      className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Icon name="check" className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVerifyMode('reject')}
                      className="py-2 px-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Icon name="x" className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {isResolved && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-medium">
                <Icon name="check-circle-2" className="w-4 h-4 shrink-0" />
                <span>Report verified and closed.</span>
              </div>
            )}
          </div>

          {/* ADD REMARKS / PROGRESS NOTE */}
          {canAddRemark && (
            <form
              onSubmit={handleRemarkSubmit}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
            >
              <label
                htmlFor="authority-remark-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {lang === 'bn' ? 'অগ্রগতি মন্তব্য যোগ করুন' : 'Add Progress Remark'}
              </label>
              <textarea
                id="authority-remark-input"
                rows={2}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="e.g. Repair materials dispatched, crew arriving at 2 PM..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-xs text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!remark.trim() || remarkBusy}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 disabled:opacity-40 text-xs font-semibold transition-colors cursor-pointer"
              >
                {remarkBusy ? 'Saving remark…' : 'Save Remark'}
              </button>
            </form>
          )}

          {/* UPLOAD RESOLUTION EVIDENCE */}
          {canUploadEvidence && (
            <form
              onSubmit={handleEvidenceSubmit}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <Icon name="camera" className="w-3.5 h-3.5" />
                <span>
                  {isRejected
                    ? 'Resubmit Resolution Evidence'
                    : hasEvidence
                    ? 'Upload Revised Evidence'
                    : 'Upload Resolution Evidence'}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Completion Photo <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 dark:text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 dark:file:bg-emerald-950/50 file:text-emerald-700 dark:file:text-emerald-300 hover:file:bg-emerald-100 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Completion Notes <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                  placeholder="Describe completed work on site..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-xs text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={!evidenceFile || !evidenceNote.trim() || evidenceBusy}
                className="w-full py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Icon name="upload" className="w-3.5 h-3.5" />
                <span>{evidenceBusy ? 'Uploading evidence…' : 'Submit Resolution Evidence'}</span>
              </button>
            </form>
          )}

          {/* COLLAPSIBLE CONTRACTOR DISPATCH (Preserved without cluttering primary flow) */}
          {(contractorMatches.length > 0 || offers.length > 0) && (
            <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center justify-between">
                <span>Contractor Work Orders ({offers.length})</span>
              </summary>

              <div className="mt-4 space-y-4">
                {contractorMatches.length > 0 && (
                  <div className="space-y-2">
                    <select
                      value={offerForm?.contractor_id || ''}
                      onChange={(e) =>
                        onOfferFormChange?.({ ...offerForm, contractor_id: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-white"
                    >
                      {contractorMatches.map((c) => (
                        <option key={c.contractor_id} value={c.contractor_id}>
                          {c.name} · {c.match_score}% Match · ★{c.rating}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Budget (BDT)"
                        value={offerForm?.budget_cap || ''}
                        onChange={(e) =>
                          onOfferFormChange?.({ ...offerForm, budget_cap: e.target.value })
                        }
                        className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-white font-mono"
                      />
                      <button
                        type="button"
                        disabled={
                          complaint.needs_review ||
                          offers.some((o) =>
                            ['Sent', 'Accepted', 'In Progress', 'Proof Submitted', 'Approved'].includes(
                              o.status
                            )
                          )
                        }
                        onClick={onAssignContractor}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                      >
                        Dispatch
                      </button>
                    </div>
                  </div>
                )}

                {offers.length > 0 && (
                  <div className="space-y-2.5">
                    {offers.map((offer) => (
                      <div
                        key={offer.offer_id}
                        className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {offer.contractor_name} · BDT {Number(offer.budget_cap).toLocaleString()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {offer.status}
                          </span>
                        </div>
                        {offer.status === 'Proof Submitted' && (
                          <div className="space-y-2 pt-1">
                            {offer.after_image_url && (
                              <img
                                src={absoluteMediaUrl(offer.after_image_url)}
                                alt="Contractor completion proof"
                                className="h-24 w-full object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                              />
                            )}
                            {offer.report_url && (
                              <a
                                href={offer.report_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                              >
                                <Icon name="external-link" className="w-3 h-3" />
                                <span>Open Drive report</span>
                              </a>
                            )}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeOfferStatus?.(
                                    offer,
                                    'In Progress',
                                    'Final review requested changes; contractor must resubmit proof.'
                                  )
                                }
                                className="flex-1 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Request changes
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeOfferStatus?.(
                                    offer,
                                    'Approved',
                                    'Final proof approved; contractor payment released.'
                                  )
                                }
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Approve & Pay
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
