/**
 * Submits an assistant action request to the backend API.
 *
 * @param {Object} params - Request parameters.
 * @param {string} params.action - Selected action ('support' | 'script' | 'resource').
 * @param {string} [params.note] - Optional user context string.
 * @returns {Promise<string>} Assistant reply text.
 * @throws {Error} If the server responds with an error status or invalid payload.
 */
export async function submitAssistantRequest({ action, note }) {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action, note }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload?.error || 'Unable to reach the assistant right now.');
  }

  return payload.message || 'Support is ready.';
}

