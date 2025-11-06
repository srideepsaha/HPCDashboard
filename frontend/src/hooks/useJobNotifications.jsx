// src/hooks/useJobNotifications.js
import React from 'react';
import { useAuth } from '@clerk/clerk-react';
import { openJobsOverviewStream } from '../api';

export function useJobNotifications() {
  const { isSignedIn } = useAuth();
  const [events, setEvents] = React.useState([]); // [{job_id, user_id, queue, project, at, ...raw}]
  const seen = React.useRef(new Set());

  React.useEffect(() => {
    if (!isSignedIn) return;

    let closed = false;
    let sub; // will hold the { close() } from openJobsOverviewStream

    (async () => {
      try {
        sub = await openJobsOverviewStream({
          onOpen: () => {
            // console.debug('overview SSE open');
          },
          onMessage: (card) => {
            if (closed) return;
            try {
              const jobId = card?.job_id;
              if (!jobId) return;

              // Only show first toast per job_id (avoid spam)
              if (seen.current.has(jobId)) return;
              seen.current.add(jobId);

              const ev = { ...card, at: Date.now() };
              setEvents((prev) => [ev, ...prev].slice(0, 50));

              // Optional native notification
              if ('Notification' in window && Notification.permission === 'granted') {
                const who = card.user || card.user_id || '';
                const q = card.queue || '';
                const proj = card.project || '';
                const body = [who, q, proj].filter(Boolean).join(' • ');
                const n = new Notification(`Job ${jobId} is running`, { body });
                n.onclick = () => window.open(`/job/${encodeURIComponent(jobId)}`, '_blank');
              }
            } catch {
              // ignore malformed frames
            }
          },
          onError: () => {
            // Let the fetch-based SSE end; we don't auto-retry here.
            // If you want retries, you can implement a backoff and call openJobsOverviewStream again.
          },
        });
      } catch {
        // failed to open stream (e.g., 401 before sign-in token available)
      }
    })();

    return () => {
      closed = true;
      try { sub?.close?.(); } catch {}
    };
  }, [isSignedIn]);

  const dismiss = (job_id) => setEvents((prev) => prev.filter((e) => e.job_id !== job_id));
  const dismissAll = () => setEvents([]);

  return { events, dismiss, dismissAll };
}
