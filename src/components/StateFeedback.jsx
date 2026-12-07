import React from 'react';
import Icon from './Icon';

export function LoadingState({ message = 'Loading data…', compact = false }) {
  return (
    <div
      data-testid="loading-state"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-10 px-4' : 'py-16 px-6'
      }`}
    >
      <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center mb-3 shadow-saas-xs">
        <Icon name="refresh-cw" className="w-4 h-4 text-slate-600 dark:text-slate-300 animate-spin" />
      </div>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}

export function ErrorBanner({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Retry',
}) {
  return (
    <div
      data-testid="api-error-banner"
      role="alert"
      className="rounded-xl border border-red-200/80 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon name="alert-circle" className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-red-900 dark:text-red-200">{title}</div>
          {message && (
            <p className="text-xs text-red-700/90 dark:text-red-300/80 mt-0.5 break-words">{message}</p>
          )}
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111622] border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-saas-xs"
        >
          <Icon name="refresh-cw" className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, description, action }) {
  return (
    <div className="py-14 px-6 text-center flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-400 mb-3 shadow-saas-xs">
        <Icon name={icon} className="w-4 h-4" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
