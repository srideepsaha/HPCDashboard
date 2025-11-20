// src/sse.js
// Robust SSE over fetch with Authorization, proper parsing, heartbeats, and reconnects.

function getClerk() {
  return typeof window !== "undefined" ? window.Clerk : undefined;
}

async function bearerHeader() {
  const clerk = getClerk();
  try {
    await clerk?.load?.();
    const token = await clerk?.session?.getToken({
      template: "Authentication",
      skipCache: true,
    });
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export function openSSE(
  url,
  {
    onOpen,
    onMessage,
    onError,
    heartbeatTimeoutMs = 300000, // ms; 0 or null = disable heartbeat
  } = {},
) {

  let aborted = false;
  let reader = null;
  let ctrl = null;
  let reconnectTimer = null;
  let lastEventId = null;

  let heartbeatTimer = null;

  const clearTimers = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (heartbeatTimer) {
      clearTimeout(heartbeatTimer);
      heartbeatTimer = null;
    }
  };

  const scheduleHeartbeat = () => {
    // if heartbeatTimeoutMs <= 0 or falsy, heartbeat is disabled
    if (!heartbeatTimeoutMs || heartbeatTimeoutMs <= 0) return;

    if (heartbeatTimer) clearTimeout(heartbeatTimer);
    heartbeatTimer = setTimeout(() => {
      // stale connection: force reconnect
      safelyAbort();
    }, heartbeatTimeoutMs);
  };

  const safelyAbort = () => {
    try { ctrl?.abort?.(); } catch {}
  };

  const cleanup = () => {
    try { reader?.cancel?.(); } catch {}
    reader = null;
    ctrl = null;
    clearTimers();
  };

  const reconnect = (attempt) => {
    if (aborted) return;
    const base = 1000;            // 1s
    const max = 15000;            // 15s cap
    const delay = Math.min(max, base * Math.pow(2, attempt)); // 1s,2s,4s,8s,15s...
    reconnectTimer = setTimeout(() => connect(attempt + 1), delay);
  };

  async function connect(attempt = 0) {
    if (aborted) return;

    cleanup();
    ctrl = new AbortController();

    try {
      const auth = await bearerHeader();
      const headers = {
        ...auth,
        "Accept": "text/event-stream",
        "Cache-Control": "no-cache",
        // NOTE: Browsers ignore 'Connection' header; leaving it out avoids warnings.
        ...(lastEventId ? { "Last-Event-ID": lastEventId } : {}),
      };

      const res = await fetch(url, {
        method: "GET",
        headers,
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        // Hard failure → notify once, then try reconnecting.
        onError && onError(new Error(`SSE failed: ${res.status}`));
        return reconnect(attempt);
      }

      // Connected!
      onOpen && onOpen();
      scheduleHeartbeat();

      reader = res.body.getReader();
      const decoder = new TextDecoder();

      // RFC-compliant SSE parsing state
      let buffer = "";
      let eventName = "message";
      let dataLines = [];
      let pendingId = lastEventId;

      const dispatchEvent = () => {
        if (!dataLines.length) return;
        const dataStr = dataLines.join("\n");
        // Only parse JSON for 'message' events or any event with JSON payloads
        try {
          const parsed = JSON.parse(dataStr);
          onMessage && onMessage(parsed, { event: eventName, id: pendingId || null });
        } catch {
          // Non-JSON payloads are ignored for your current usage.
          // If you later send non-JSON events, expose another callback or pass raw string.
        }
        dataLines = [];
        eventName = "message";
      };

      // Read loop
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        scheduleHeartbeat(); // got bytes → connection alive

        buffer += decoder.decode(value, { stream: true });

        // Split on CRLF or LF boundaries into complete "fields blocks"
        let idx;
        while ((idx = buffer.indexOf("\n\n")) !== -1 || (idx = buffer.indexOf("\r\n\r\n")) !== -1) {
          const chunk = buffer.slice(0, idx);
          buffer = buffer.slice(idx + (buffer[idx] === "\r" ? 4 : 2));

          // Process chunk line by line
          const lines = chunk.split(/\r?\n/);
          // Reset per-event fields BEFORE parsing block per spec
          eventName = "message";
          dataLines = [];
          // don't reset pendingId here; 'id' field applies after dispatch

          for (const raw of lines) {
            // Comment / heartbeat
            if (!raw || raw.startsWith(":")) {
              // heartbeat like ":ok" — just ignore content; heartbeat already refreshes timer
              continue;
            }
            // field:value or field: value
            const colon = raw.indexOf(":");
            let field, value;
            if (colon === -1) {
              field = raw;
              value = "";
            } else {
              field = raw.slice(0, colon);
              value = raw.slice(colon + 1);
              if (value.startsWith(" ")) value = value.slice(1);
            }

            switch (field) {
              case "event":
                eventName = value || "message";
                break;
              case "data":
                dataLines.push(value);
                break;
              case "id":
                pendingId = value || ""; // empty is valid and clears Last-Event-ID
                break;
              case "retry":
                // Optional: you could adapt backoff based on server hint
                break;
              default:
                // ignore unknown fields
                break;
            }
          }

          // Blank line ended the event → dispatch
          dispatchEvent();
          // Persist last event id if any provided
          if (typeof pendingId === "string") lastEventId = pendingId;
        }
      }

      // Natural close from server → try reconnecting
      if (!aborted) reconnect(attempt);
    } catch (err) {
      if (aborted) return; // closed by client
      onError && onError(err);
      reconnect(attempt);
    } finally {
      cleanup();
    }
  }

  // Kick off initial connection (async), but return a sync handle now.
  connect(0);

    // NEW: Reconnect automatically when tab becomes visible again
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && !aborted) {
        console.info("Tab visible again — reconnecting SSE");
        safelyAbort(); // close old one
        connect(0);    // restart stream
      }
    });
  }

  return {
    close() {
      aborted = true;
      cleanup();
      safelyAbort();
    },
  };
}
