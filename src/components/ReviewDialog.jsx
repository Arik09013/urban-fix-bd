import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function ReviewDialog({ report, onClose, onConfirm, busy }) {
  const [form, setForm] = useState({ category: '', severity: '', department: '', reason: '' });
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (report) {
      setForm({
        category: report.category || '',
        severity: report.severity || '',
        department: report.department === 'Needs Review' ? '' : report.department || '',
        reason: '',
      });
    }
  }, [report]);
  useEffect(() => {
    if (!report) return undefined;
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    dialog?.querySelector('select, input, textarea, button')?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onCloseRef.current();
      if (event.key !== 'Tab' || !dialog) return;
      const controls = [
        ...dialog.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        ),
      ];
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [report, busy]);

  if (!report) return null;
  const valid =
    form.category && form.severity && form.department.trim() && form.reason.trim().length >= 3;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        aria-describedby="review-description"
        className="w-full max-w-xl bg-white dark:bg-[#111622] border border-slate-200/90 dark:border-slate-800 shadow-saas-lg rounded-2xl p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400">
              Human review · {report.id}
            </div>
            <h2 id="review-title" className="mt-1 text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Confirm routing decision
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review"
            className="rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 p-1.5 transition-colors cursor-pointer"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <p id="review-description" className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Review the evidence and correct the AI recommendation before this case is routed for operational dispatch.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-lg p-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#0D111A] border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 shadow-saas-xs"
            >
              <option>Road Infrastructure</option>
              <option>Waste Management</option>
              <option>Water Supply</option>
              <option>Drainage / Sewerage</option>
              <option>Street Lighting</option>
              <option>Public Infrastructure</option>
              <option>Other</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Severity
            <select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="mt-1.5 w-full rounded-lg p-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#0D111A] border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 shadow-saas-xs"
            >
              <option>Critical</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </label>
          <label className="sm:col-span-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            Department
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="mt-1.5 w-full rounded-lg p-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#0D111A] border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 shadow-saas-xs"
              placeholder="Responsible department"
            />
          </label>
          <label className="sm:col-span-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            Decision note
            <textarea
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              rows="3"
              className="mt-1.5 w-full resize-none rounded-lg p-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#0D111A] border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 shadow-saas-xs"
              placeholder="Explain what was checked or corrected"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid || busy}
            onClick={() => onConfirm(form)}
            className="rounded-lg bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 px-5 py-2 text-xs font-semibold shadow-saas-xs transition-colors disabled:opacity-40 cursor-pointer"
          >
            {busy ? 'Saving…' : 'Confirm review'}
          </button>
        </div>
      </section>
    </div>
  );
}
