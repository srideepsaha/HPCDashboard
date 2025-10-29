// src/sse.js
// Lightweight SSE over fetch so we can include Authorization Bearer tokens.

function getClerk() {
  return typeof window !== "undefined" ? window.Clerk : undefined;
}

async function bearerHeader() {
  const clerk = getClerk();
  try {
    // Ensure Clerk is loaded and force a fresh token to avoid 401/403 from stale cache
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

/**
 * Open an SSE stream using Fetch (so we can send Authorization).
 * Returns { close() }.
 */
export async function openSSE(url, { onOpen, onMessage, onError } = {}) {
  const ctrl = new AbortController();
  let reader;

  try {
    const headers = await bearerHeader();
    const res = await fetch(url, {
      method: "GET",
      headers,
      signal: ctrl.signal,
    });

    if (!res.ok || !res.body) {
      onError && onError(new Error(`SSE failed: ${res.status}`));
      return { close() {} };
    }

    onOpen && onOpen();

    reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    (async () => {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Process complete SSE events separated by blank lines
          let sep;
          while ((sep = buffer.indexOf("\n\n")) >= 0) {
            const chunk = buffer.slice(0, sep);
            buffer = buffer.slice(sep + 2);

            // Each event can have multiple lines; parse those starting with "data: "
            const lines = chunk.split(/\r?\n/);
            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const dataStr = line.slice(6);
                try {
                  const parsed = JSON.parse(dataStr);
                  onMessage && onMessage(parsed);
                } catch {
                  // ignore invalid frames
                }
              }
              // ignore comments (:ok) and other fields
            }
          }
        }
      } catch (err) {
        // Reader was aborted or network error
        if (ctrl.signal.aborted) return;
        onError && onError(err);
      }
    })();
  } catch (err) {
    onError && onError(err);
  }

  return {
    close() {
      try {
        ctrl.abort();
      } catch {}
    },
  };
}
