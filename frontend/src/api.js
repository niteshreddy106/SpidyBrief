const API_BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const err = await res.json()
      msg = err.detail || msg
    } catch {
      // ignore json parse error
    }
    throw new Error(msg)
  }
  return res.json()
}

export const api = {
  health: () => request('/health'),
  getSamples: () => request('/samples'),
  listBriefs: () => request('/briefs'),
  getBrief: (briefId) => request(`/briefs/${briefId}`),
  analyze: (payload) =>
    request('/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  updateRequirement: (briefId, reqId, payload) =>
    request(`/briefs/${briefId}/requirements/${reqId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createRequirement: (briefId, payload) =>
    request(`/briefs/${briefId}/requirements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteRequirement: (briefId, reqId) =>
    request(`/briefs/${briefId}/requirements/${reqId}`, { method: 'DELETE' }),
  selectOption: (briefId, reqId, optionId, actor = 'Developer') =>
    request(`/briefs/${briefId}/requirements/${reqId}/select-option`, {
      method: 'POST',
      body: JSON.stringify({ option_id: optionId, actor }),
    }),
  getRipple: (briefId, reqId) => request(`/briefs/${briefId}/ripple/${reqId}`),
  simulateRipple: (briefId, reqId) =>
    request(`/briefs/${briefId}/ripple/${reqId}/simulate`, { method: 'POST' }),
  getDNA: (briefId, reqId) =>
    request(`/briefs/${briefId}/dna${reqId ? `?req_id=${encodeURIComponent(reqId)}` : ''}`),
  getAudit: (briefId, q = '') =>
    request(`/briefs/${briefId}/audit${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  addAuditNote: (briefId, payload) =>
    request(`/briefs/${briefId}/audit/note`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  exportPdfUrl: (briefId) => `${API_BASE}/briefs/${briefId}/export-pdf`,
}
