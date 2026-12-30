const API_BASE = '/api'

// ---- Client-side fallback engine (powers GitHub Pages / static public URL) ----
const SAMPLES = [
  {
    id: 'ecommerce-mvp',
    title: 'E-Commerce Storefront MVP',
    client_name: 'Arjun Mehta · RetailCo',
    raw_text:
      'I want an e-commerce website. Users should be able to buy products.\n' +
      'Make it fast, secure & simple.\n' +
      'Customers should browse items by category and see clear product photos.\n' +
      'We need a checkout flow that feels modern and works well on phones.',
  },
  {
    id: 'telehealth-app',
    title: 'Telehealth Clinic Portal',
    client_name: 'Dr. Priya Nair · CareBridge',
    raw_text:
      'We need a web app where patients can book video consultations with doctors.\n' +
      'Make the interface clean, reliable, and user-friendly for seniors.\n' +
      'Doctors should view appointment schedules and write digital prescriptions.\n' +
      'Everything must be scalable because we plan to expand across cities.',
  },
  {
    id: 'saas-dashboard',
    title: 'B2B SaaS Analytics Hub',
    client_name: 'Marcus Cole · MetricFlow',
    raw_text:
      'Build a dashboard where team leads track weekly sales KPIs in real time.\n' +
      'Managers should export reports and invite team members by email.\n' +
      'Make it super fast and visually modern like Linear.\n' +
      'It should be easy to maintain and flexible for future integrations.',
  },
]

const VAGUE_OPTIONS = {
  fast: [
    { id: 'opt-fast-a', label: 'Option A: LCP < 2s + Edge Caching (Recommended)', description: 'Sub-2s load, Redis caching, HTTP/2 CDN.', spec_text: 'Achieve LCP < 2.0s on 4G mobile with edge caching.', recommended: true },
    { id: 'opt-fast-b', label: 'Option B: Static CDN Caching', description: 'Pre-rendered static routes via global CDN.', spec_text: 'Serve catalog/marketing pages via static CDN.' },
    { id: 'opt-fast-c', label: 'Option C: MVP Baseline Speed', description: 'Standard compression and pagination (< 3.5s).', spec_text: 'Compressed assets and code splitting.' },
  ],
  secure: [
    { id: 'opt-sec-a', label: 'Option A: SSL + OAuth 2.0 + RBAC (Recommended)', description: 'TLS 1.3, OAuth 2.0, OWASP hardening.', spec_text: 'TLS 1.3, OAuth 2.0, bcrypt hashing, and RBAC.', recommended: true },
    { id: 'opt-sec-b', label: 'Option B: Enterprise Compliance Pack', description: 'MFA, WAF, SOC 2 / PCI-DSS audit logging.', spec_text: 'Mandatory MFA, WAF, and PCI-scoped tokens.' },
  ],
  simple: [
    { id: 'opt-sim-a', label: 'Option A: 3-Click Guided Flow (Recommended)', description: 'Minimal navigation and streamlined mobile UX.', spec_text: 'Limit primary journey to ≤ 3 steps.', recommended: true },
    { id: 'opt-sim-b', label: 'Option B: Single-Page Minimal UI', description: 'Focus on essential v1 actions only.', spec_text: 'Deliver single focused workspace view.' },
  ],
  modern: [
    { id: 'opt-mod-a', label: 'Option A: Tokenized Design System (Recommended)', description: 'Crisp typography, responsive grid, WCAG AA.', spec_text: 'Tokenized responsive design system with AA contrast.', recommended: true },
    { id: 'opt-mod-b', label: 'Option B: Utility-First Clean SaaS', description: 'Compact layout focused on speed & clarity.', spec_text: 'Compact tables and keyboard-friendly controls.' },
  ],
}

const GAP_RULES = [
  { area: 'Payments', kw: ['payment', 'stripe', 'razorpay', 'billing'], applies: ['e-commerce', 'buy', 'checkout', 'book', 'saas'], qs: ['Which payment gateways must be supported (e.g., Stripe, Razorpay, UPI)?', 'Do we need refunds, promo codes, or GST/VAT tax calculation?'] },
  { area: 'Delivery', kw: ['delivery', 'shipping', 'courier', 'tracking'], applies: ['e-commerce', 'buy', 'product', 'store'], qs: ['What delivery carriers or shipping methods are required?', 'Should customers receive live tracking notifications?'] },
  { area: 'Admin Panel', kw: ['admin', 'inventory', 'cms', 'permission'], applies: ['e-commerce', 'buy', 'doctor', 'team', 'saas', 'dashboard', 'app', 'website'], qs: ['Who manages inventory, users, or content, and what admin roles are required?'] },
  { area: 'Deadline', kw: ['deadline', 'launch', 'week', 'month', 'timeline'], applies: [''], qs: ['What is the target launch date or MVP demo deadline?'] },
  { area: 'Authentication & Roles', kw: ['login', 'signup', 'auth', 'sso', 'oauth'], applies: ['user', 'customer', 'doctor', 'patient', 'team', 'buy'], qs: ['Can users proceed as guests, or are accounts/SSO mandatory?'] },
]

const localState = {
  briefs: {},
  dna: [],
  audit: [],
}

const nowIso = () => new Date().toISOString()
const expIso = (h = 48) => new Date(Date.now() + h * 3600000).toISOString()
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`

function localBuildBlueprint(rawText) {
  const low = rawText.toLowerCase()
  if (low.includes('e-commerce') || low.includes('buy') || low.includes('checkout')) {
    return {
      project_type: 'E-Commerce Storefront & Order Platform',
      executive_summary: 'Online shopping platform covering product discovery, cart & checkout, payments, fulfillment, and an admin dashboard.',
      estimated_timeline: '4–6 weeks (MVP) · 8–10 weeks (Full Production)',
      core_modules: [
        { name: 'Storefront & Product Catalog', description: 'Mobile-friendly browsing pages.', tasks: ['Home & collections', 'Category filters & search', 'Product gallery & variants'] },
        { name: 'Cart & Checkout Flow', description: 'Frictionless purchasing journey.', tasks: ['Persistent cart', 'Shipping & promo codes', 'Order receipt'] },
        { name: 'Payment & Tax Integration', description: 'PCI-scoped gateway & refunds.', tasks: ['Stripe / Razorpay / UPI', 'Webhook verification', 'Invoices & refunds'] },
        { name: 'Order Fulfillment', description: 'Shipping rates & tracking.', tasks: ['Courier API / flat rate', 'Status pipeline', 'Email/SMS alerts'] },
        { name: 'Admin & Inventory', description: 'Back-office operations panel.', tasks: ['Product CRUD & stock alerts', 'Order management', 'Sales KPIs'] },
        { name: 'Auth & Deployment', description: 'Security, backups & launch.', tasks: ['OAuth 2.0 + guest checkout', 'TLS 1.3 & rate limits', 'CI/CD deploy'] },
      ],
      recommended_stack: {
        Frontend: 'React / Next.js + Tailwind CSS',
        Backend: 'FastAPI / Node.js REST API',
        Database: 'PostgreSQL / MongoDB + Redis',
        Payments: 'Stripe or Razorpay',
        Hosting: 'Vercel + Render / CDN',
      },
      phases: [
        { phase: 'Phase 1 · Core Storefront MVP', duration: 'Weeks 1–2', deliverables: ['Auth & schema', 'Catalog & search', 'Cart state'] },
        { phase: 'Phase 2 · Checkout & Payments', duration: 'Weeks 3–4', deliverables: ['Checkout flow', 'Gateway webhooks', 'Email receipts'] },
        { phase: 'Phase 3 · Admin & Fulfillment', duration: 'Weeks 5–6', deliverables: ['Inventory panel', 'Tracking API', 'QA testing'] },
        { phase: 'Phase 4 · Launch', duration: 'Week 7+', deliverables: ['Production deploy', 'Monitoring', 'Handoff docs'] },
      ],
    }
  }
  return {
    project_type: 'Custom Full-Stack Web Application',
    executive_summary: 'End-to-end web application tailored to the brief covering core UI, API, storage, auth, and deployment.',
    estimated_timeline: '4–6 weeks (MVP)',
    core_modules: [
      { name: 'Core User Interface', description: 'Responsive screens for main flows.', tasks: ['Wireframes & layout', 'Interactive components', 'Validation & states'] },
      { name: 'Backend API & Database', description: 'Validated endpoints & storage.', tasks: ['Data modeling', 'REST API routes', 'Error handling'] },
      { name: 'Auth & Admin', description: 'Access control & operations.', tasks: ['Login & roles', 'Admin dashboard', 'Audit logging'] },
      { name: 'QA & Launch', description: 'Testing and production rollout.', tasks: ['Automated checks', 'Cloud deploy', 'Documentation'] },
    ],
    recommended_stack: {
      Frontend: 'React + Tailwind CSS',
      Backend: 'FastAPI (Python) + Pydantic v2',
      Database: 'MongoDB or PostgreSQL',
      Hosting: 'Vercel + Render',
    },
    phases: [
      { phase: 'Phase 1 · Architecture & MVP', duration: 'Weeks 1–2', deliverables: ['Schema', 'Core UI', 'Primary APIs'] },
      { phase: 'Phase 2 · Integrations', duration: 'Weeks 3–4', deliverables: ['Auth & roles', 'Admin panel', 'Notifications'] },
      { phase: 'Phase 3 · QA & Launch', duration: 'Weeks 5–6', deliverables: ['Testing', 'Deploy', 'Docs'] },
    ],
  }
}

function rebuildGraph(requirements) {
  const presets = [
    [135, 125], [315, 235], [535, 145], [535, 315], [335, 395],
    [745, 180], [745, 345], [150, 290], [430, 85], [170, 415],
  ]
  const edges = []
  const reqMap = Object.fromEntries(requirements.map((r) => [r.id, r]))
  requirements.forEach((r) => {
    ;(r.dependencies || []).forEach((d) => {
      if (reqMap[d] && d !== r.id) edges.push({ source: r.id, target: d, relation: 'impacts' })
    })
  })
  const nodes = requirements.map((r, i) => {
    const [x, y] = presets[i % presets.length]
    const clean = r.title.replace('Missing: ', '').replace('Vague terms: ', 'Vague: ')
    return {
      id: r.id,
      label: r.title,
      short_label: clean.length > 22 ? clean.slice(0, 20) + '…' : clean,
      status: r.status,
      category: r.category,
      version: r.version,
      x,
      y,
      layer: 0,
    }
  })
  return { nodes, edges }
}

function localAnalyze(payload) {
  const rawText = payload.raw_text
  const sentences = rawText.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean)
  const requirements = []
  let idx = 1
  const nextId = () => `REQ-${String(idx++).padStart(3, '0')}`

  sentences.forEach((s) => {
    const low = s.toLowerCase()
    const vague = Object.keys(VAGUE_OPTIONS).filter((t) => new RegExp(`\\b${t}\\b`).test(low))
    const pureQuality = vague.length > 0 && /make it|feels |must be|should be/.test(low)
    const verified = rawText.includes(s)
    if (!pureQuality) {
      requirements.push({
        id: nextId(),
        title: s.length > 40 ? s.slice(0, 38).trim() + '…' : s.replace(/\.$/, ''),
        description: 'Directly stated client requirement backed by verbatim source text.',
        status: verified ? 'CONFIRMED' : 'UNCLEAR',
        category: 'Functional',
        quote: s,
        quote_verified: verified,
        vague_terms: vague,
        intent_options: [],
        client_questions: [],
        dependencies: [],
        version: 1,
        source: 'ai',
      })
    }
    if (vague.length > 0) {
      requirements.push({
        id: nextId(),
        title: `Vague terms: ${vague.join(', ')}`,
        description: 'Subjective adjectives detected. Select a concrete option to confirm.',
        status: 'UNCLEAR',
        category: 'Quality',
        quote: verified ? s : null,
        quote_verified: verified,
        vague_terms: vague,
        intent_options: VAGUE_OPTIONS[vague[0]] || [],
        client_questions: [],
        dependencies: [],
        version: 1,
        expiry_hours: 48,
        expires_at: expIso(48),
        source: 'ai',
      })
    }
  })

  const lowRaw = rawText.toLowerCase()
  const omitted = []
  const allQs = []
  GAP_RULES.forEach((rule) => {
    if (rule.applies.some((k) => lowRaw.includes(k)) && !rule.kw.some((k) => lowRaw.includes(k))) {
      omitted.push(rule.area)
      allQs.push(...rule.qs)
      requirements.push({
        id: nextId(),
        title: `Missing: ${rule.area}`,
        description: `${rule.area} expectations are not stated in the original client message.`,
        status: 'MISSING/TBC',
        category: rule.area,
        quote: null,
        quote_verified: false,
        vague_terms: [],
        intent_options: [],
        client_questions: rule.qs,
        dependencies: [],
        version: 1,
        expiry_hours: 48,
        expires_at: expIso(48),
        source: 'ai',
      })
    }
  })

  if (requirements.length >= 3) {
    requirements[0].dependencies = [requirements[requirements.length - 1].id]
    if (requirements[1]) requirements[1].dependencies = [requirements[Math.min(2, requirements.length - 1)].id]
  }

  const id = uid('BRF')
  const brief = {
    id,
    title: payload.title || 'Project Brief',
    client_name: payload.client_name || 'Client Lead',
    raw_text: rawText,
    requirements,
    omitted_areas: omitted,
    clarification_questions: allQs,
    graph: rebuildGraph(requirements),
    blueprint: localBuildBlueprint(rawText),
    engine_mode: 'Browser Demo Engine (Zero-Hallucination Mode)',
    created_at: nowIso(),
    updated_at: nowIso(),
  }
  localState.briefs[id] = brief
  requirements.forEach((r) => {
    localState.dna.push({
      id: uid('DNA'),
      brief_id: id,
      req_id: r.id,
      version: 1,
      timestamp: nowIso(),
      actor: 'SpidyBrief Engine',
      change_type: 'CREATED_V1',
      new_status: r.status,
      summary: r.quote_verified ? 'Quote verified verbatim inside client input.' : `Flagged as ${r.status}.`,
      quote: r.quote,
    })
  })
  localState.audit.unshift({
    id: uid('AUD'),
    brief_id: id,
    timestamp: nowIso(),
    actor: 'SpidyBrief Engine',
    event_type: 'BRIEF_ANALYZED',
    severity: 'info',
    message: `Parsed ${requirements.length} items from raw brief.`,
  })
  return brief
}

async function safeRequest(path, options = {}, fallbackFn) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('application/json')) throw new Error('Non-JSON response')
    return await res.json()
  } catch (err) {
    if (fallbackFn) return fallbackFn()
    throw err
  }
}

export const api = {
  health: () => safeRequest('/health', {}, () => ({ status: 'running', storage_mode: 'browser_demo' })),
  getSamples: () => safeRequest('/samples', {}, () => ({ samples: SAMPLES })),
  listBriefs: () => safeRequest('/briefs', {}, () => ({ briefs: Object.values(localState.briefs) })),
  getBrief: (briefId) => safeRequest(`/briefs/${briefId}`, {}, () => localState.briefs[briefId]),
  analyze: (payload) =>
    safeRequest('/analyze', { method: 'POST', body: JSON.stringify(payload) }, () => localAnalyze(payload)),
  updateRequirement: (briefId, reqId, payload) =>
    safeRequest(
      `/briefs/${briefId}/requirements/${reqId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      () => {
        const b = localState.briefs[briefId]
        const r = b.requirements.find((x) => x.id === reqId)
        if (r) {
          Object.assign(r, payload, { version: r.version + 1, source: 'human', updated_at: nowIso() })
          b.graph = rebuildGraph(b.requirements)
          localState.dna.push({ id: uid('DNA'), brief_id: briefId, req_id: reqId, version: r.version, timestamp: nowIso(), actor: 'Developer', change_type: 'HUMAN_EDIT', new_status: r.status, summary: payload.reason || 'Updated requirement.', quote: r.quote })
          localState.audit.unshift({ id: uid('AUD'), brief_id: briefId, timestamp: nowIso(), actor: 'Developer', event_type: 'REQUIREMENT_UPDATED', req_id: reqId, severity: 'success', message: `${reqId} updated to v${r.version}.` })
        }
        return { ...b }
      },
    ),
  createRequirement: (briefId, payload) =>
    safeRequest(
      `/briefs/${briefId}/requirements`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => {
        const b = localState.briefs[briefId]
        const req = { id: `REQ-${String(b.requirements.length + 1).padStart(3, '0')}`, ...payload, version: 1, quote_verified: false, intent_options: [], client_questions: [], dependencies: [], source: 'human' }
        b.requirements.push(req)
        b.graph = rebuildGraph(b.requirements)
        return { ...b }
      },
    ),
  deleteRequirement: (briefId, reqId) =>
    safeRequest(`/briefs/${briefId}/requirements/${reqId}`, { method: 'DELETE' }, () => {
      const b = localState.briefs[briefId]
      b.requirements = b.requirements.filter((x) => x.id !== reqId)
      b.graph = rebuildGraph(b.requirements)
      return { ...b }
    }),
  selectOption: (briefId, reqId, optionId) =>
    safeRequest(
      `/briefs/${briefId}/requirements/${reqId}/select-option`,
      { method: 'POST', body: JSON.stringify({ option_id: optionId, actor: 'Developer' }) },
      () => {
        const b = localState.briefs[briefId]
        const r = b.requirements.find((x) => x.id === reqId)
        const opt = r?.intent_options?.find((o) => o.id === optionId)
        if (r && opt) {
          r.status = 'CONFIRMED'
          r.description = opt.spec_text
          r.version += 1
          r.source = 'resolved'
          localState.dna.push({ id: uid('DNA'), brief_id: briefId, req_id: reqId, version: r.version, timestamp: nowIso(), actor: 'Developer', change_type: 'OPTION_SELECTED', new_status: 'CONFIRMED', selected_option: opt.label, summary: `Selected ${opt.label}.` })
          localState.audit.unshift({ id: uid('AUD'), brief_id: briefId, timestamp: nowIso(), actor: 'Developer', event_type: 'INTENT_RESOLVED', req_id: reqId, severity: 'success', message: `${reqId} resolved via ${opt.label}.` })
        }
        return { ...b }
      },
    ),
  getRipple: (briefId, reqId) =>
    safeRequest(`/briefs/${briefId}/ripple/${reqId}`, {}, () => {
      const b = localState.briefs[briefId]
      const edges = b?.graph?.edges || []
      const impacted = []
      const depthMap = {}
      const visited = new Set([reqId])
      const queue = [[reqId, 0]]
      const traversed = []
      while (queue.length) {
        const [curr, d] = queue.shift()
        edges.filter((e) => e.source === curr).forEach((e) => {
          traversed.push(e)
          if (!visited.has(e.target)) {
            visited.add(e.target)
            impacted.push(e.target)
            depthMap[e.target] = d + 1
            queue.push([e.target, d + 1])
          }
        })
      }
      return {
        source_id: reqId,
        source_label: reqId,
        impacted_ids: impacted,
        impacted_labels: impacted,
        depth_map: depthMap,
        edges_traversed: traversed,
        alert_message: impacted.length ? `Modifying ${reqId} impacts ${impacted.join(' & ')}` : `${reqId} has 0 downstream impacts.`,
      }
    }),
  simulateRipple: (briefId, reqId) =>
    safeRequest(`/briefs/${briefId}/ripple/${reqId}/simulate`, { method: 'POST' }, async () => {
      const res = await api.getRipple(briefId, reqId)
      localState.audit.unshift({ id: uid('AUD'), brief_id: briefId, timestamp: nowIso(), actor: 'Ripple Predictor', event_type: 'RIPPLE_SIMULATED', req_id: reqId, severity: 'warning', message: res.alert_message })
      return res
    }),
  getDNA: (briefId, reqId) =>
    safeRequest(`/briefs/${briefId}/dna${reqId ? `?req_id=${encodeURIComponent(reqId)}` : ''}`, {}, () => ({
      entries: localState.dna.filter((d) => d.brief_id === briefId && (!reqId || d.req_id === reqId)),
    })),
  getAudit: (briefId, q = '') =>
    safeRequest(`/briefs/${briefId}/audit${q ? `?q=${encodeURIComponent(q)}` : ''}`, {}, () => ({
      entries: localState.audit.filter(
        (a) => a.brief_id === briefId && (!q || a.message.toLowerCase().includes(q.toLowerCase())),
      ),
    })),
  addAuditNote: (briefId, payload) =>
    safeRequest(`/briefs/${briefId}/audit/note`, { method: 'POST', body: JSON.stringify(payload) }, () => {
      const entry = { id: uid('AUD'), brief_id: briefId, timestamp: nowIso(), ...payload }
      localState.audit.unshift(entry)
      return { entry }
    }),
  exportPdfUrl: (briefId) => `${API_BASE}/briefs/${briefId}/export-pdf`,
}
