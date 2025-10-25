import React from 'react';
import { API_BASE } from '../api';

export function useJobNotifications() {
  const [events, setEvents] = React.useState([]); // [{job_id, user_id, queue, project, at, ...raw}]
  const seen = React.useRef(new Set());

  React.useEffect(() => {
    // Ensure we only open one stream
    let closed = false;
    const url = `${API_BASE}/jobs/stream`;

    // Prefer native EventSource; proxy or CORS must allow SSE
    const es = new EventSource(url);

    es.onopen = () => {
      // connection OK (server sends ":ok\n\n" heartbeats too)
      // console.debug('SSE /jobs/stream opened');
    };

    es.onmessage = (evt) => {
      if (closed) return;
      try {
        const card = JSON.parse(evt.data);
        const jobId = card.job_id;
        if (!jobId) return;

        // Only show the first toast per job (avoid spam as the job updates)
        if (seen.current.has(jobId)) return;
        seen.current.add(jobId);

        const ev = { ...card, at: Date.now() };
        setEvents(prev => [ev, ...prev].slice(0, 50));

        // Optional native notification
        if ('Notification' in window && Notification.permission === 'granted') {
          const who = card.user || card.user_id || '';
          const q   = card.queue || '';
          const proj = card.project || '';
          const body = [who, q, proj].filter(Boolean).join(' • ');
          const n = new Notification(`Job ${jobId} is running`, { body });
          n.onclick = () => window.open(`/job/${encodeURIComponent(jobId)}`, '_blank');
        }
      } catch {
        // ignore malformed event
      }
    };

    es.onerror = () => {
      // Let EventSource auto-reconnect. If the server is down, it will keep trying.
      // console.warn('SSE error on /jobs/stream');
    };

    return () => {
      closed = true;
      es.close();
    };
  }, []);

  const dismiss = (job_id) => setEvents(prev => prev.filter(e => e.job_id !== job_id));
  const dismissAll = () => setEvents([]);

  return { events, dismiss, dismissAll };
}
