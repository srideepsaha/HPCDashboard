import React from 'react';

/**
 * JobToasts Component
 * 
 * Displays a stack of toast notifications for active jobs.
 * Features:
 * - Clickable toasts to navigate to job details.
 * - Dismissible individual toasts.
 * - Shows job ID, user, queue, and project info.
 */
export default function JobToasts({ items, onDismiss }) {
  return (
    <div className="fixed bottom-4 right-4 z-[100] space-y-2">
      {items.map(ev => {
        const who = ev.user || ev.user_id; // tolerate either shape
        const q = ev.queue;
        const proj = ev.project;
        return (
          <div
            key={ev.job_id}
            className="w-80 cursor-pointer rounded-lg border border-blue-200 bg-white shadow-lg dark:bg-gray-800 dark:border-gray-700"
            onClick={() => { window.location.href = `/job/${encodeURIComponent(ev.job_id)}`; }}
          >
            <div className="flex items-start gap-3 p-3">
              <div className="mt-0.5">
                <svg className="h-5 w-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 6a9 9 0 110 12A9 9 0 0112 6z" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-gray-900 dark:text-white">
                  Job is running: <span className="font-mono">{ev.job_id}</span>
                </div>
                <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                  {who && <span>{who}</span>}
                  {q && <span> • {q}</span>}
                  {proj && <span> • {proj}</span>}
                </div>
              </div>
              <button
                className="rounded p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                onClick={(e) => { e.stopPropagation(); onDismiss?.(ev.job_id); }}
                aria-label="Dismiss"
                title="Dismiss"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
