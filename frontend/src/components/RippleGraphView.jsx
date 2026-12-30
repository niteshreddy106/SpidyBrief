import { useEffect, useState } from 'react'
import { AlertTriangle, ZoomIn, ZoomOut, Maximize2, Sparkles, GitBranch } from 'lucide-react'
import { api } from '../api'

export function RippleGraphView({ brief, initialSelectedId, onSimulated, onOpenAudit }) {
  const nodes = brief?.graph?.nodes || []
  const edges = brief?.graph?.edges || []
  const [selectedId, setSelectedId] = useState(
    initialSelectedId || nodes.find((n) => n.label.toLowerCase().includes('payment'))?.id || nodes[0]?.id || null,
  )
  const [ripple, setRipple] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [simResult, setSimResult] = useState(null)
  const [simulating, setSimulating] = useState(false)

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId)
  }, [initialSelectedId])

  useEffect(() => {
    if (!brief?.id || !selectedId) return
    let active = true
    setSimResult(null)
    api.getRipple(brief.id, selectedId).then((res) => {
      if (active) setRipple(res)
    })
    return () => {
      active = false
    }
  }, [brief?.id, selectedId])

  const handleSimulate = async () => {
    if (!brief?.id || !selectedId) return
    setSimulating(true)
    try {
      const res = await api.simulateRipple(brief.id, selectedId)
      setRipple(res)
      setSimResult({
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        message: res.alert_message,
        count: res.impacted_ids?.length || 0,
      })
      onSimulated?.()
    } finally {
      setTimeout(() => setSimulating(false), 600)
    }
  }

  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]))
  const impactedSet = new Set(ripple?.impacted_ids || [])
  const edgeSet = new Set((ripple?.edges_traversed || []).map((e) => `${e.source}->${e.target}`))
  const impactedCount = ripple?.impacted_ids?.length || 0
  const maxDepth = impactedCount ? Math.max(...Object.values(ripple.depth_map || { a: 0 })) : 0
  const maxY = nodes.reduce((acc, n) => Math.max(acc, n.y), 415)
  const svgHeight = Math.max(500, maxY + 85)

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pt-4 pb-12">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14241E]/12 pb-5">
        <div className="space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B84A27] flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" /> Dependency Impact · BFS Graph
          </div>
          <h1 className="font-serif text-[44px] leading-none text-[#14241E]">
            Requirement <em className="italic font-normal text-[#1F3A31]">Ripple Predictor.</em>
          </h1>
          <p className="text-[13.5px] text-[#4C5C54]">
            Select any requirement card below to trace every downstream feature affected by a change.
          </p>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-[#FAF9F3] px-3 py-1.5 text-[#14241E] hover:border-[#2F5D52] transition"
          >
            <ZoomIn className="w-3.5 h-3.5" /> In
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
            className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-[#FAF9F3] px-3 py-1.5 text-[#14241E] hover:border-[#2F5D52] transition"
          >
            <ZoomOut className="w-3.5 h-3.5" /> Out
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-[#FAF9F3] px-3 py-1.5 text-[#14241E] hover:border-[#2F5D52] transition"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Editorial Card-Node Diagram Canvas */}
        <div className="xl:col-span-8 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#2F5D52]" />
          <svg aria-hidden="true" viewBox="0 0 600 64" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full opacity-45">
            <rect width="600" height="64" fill="#DCECE4" opacity="0.4" />
          </svg>

          <div className="p-4 luminous-grid overflow-x-auto">
            <svg
              viewBox={`0 0 920 ${svgHeight}`}
              className="w-full min-w-[680px] h-auto transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              <defs>
                <filter id="cardShadow" x="-15%" y="-15%" width="130%" height="145%">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#14241E" floodOpacity="0.1" />
                </filter>
                <marker id="edArrMuted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#9AA59D" />
                </marker>
                <marker id="edArrHot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#B84A27" />
                </marker>
              </defs>

              {/* Smooth Cubic Bezier Dependency Connectors */}
              {edges.map((e, idx) => {
                const s = nodeMap[e.source]
                const t = nodeMap[e.target]
                if (!s || !t) return null
                const isHot = edgeSet.has(`${e.source}->${e.target}`)
                const goingRight = t.x >= s.x
                const sx = goingRight ? s.x + 76 : s.x - 76
                const tx = goingRight ? t.x - 78 : t.x + 78
                const sy = s.y
                const ty = t.y
                const cx = (sx + tx) / 2
                const d = `M ${sx} ${sy} C ${cx} ${sy}, ${cx} ${ty}, ${tx} ${ty}`

                return (
                  <g key={idx}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isHot ? '#B84A27' : '#B6BFB7'}
                      strokeWidth={isHot ? 2.4 : 1.3}
                      markerEnd={isHot ? 'url(#edArrHot)' : 'url(#edArrMuted)'}
                    />
                    {isHot && (
                      <circle r="3.8" fill="#B84A27" opacity="0">
                        <animateMotion
                          dur="2s"
                          begin={`${(idx % 4) * 0.35}s`}
                          repeatCount="indefinite"
                          path={d}
                        />
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.15;0.85;1"
                          dur="2s"
                          begin={`${(idx % 4) * 0.35}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                  </g>
                )
              })}

              {/* Crisp White Paper Node Cards */}
              {nodes.map((node) => {
                const isOrigin = node.id === selectedId
                const isImpacted = impactedSet.has(node.id)
                const isConf = node.status === 'CONFIRMED'
                const depth = ripple?.depth_map?.[node.id]

                const accent = isOrigin
                  ? '#9F1239'
                  : isImpacted
                    ? '#CA8A04'
                    : isConf
                      ? '#2F5D52'
                      : '#64746C'
                const tintBg = isOrigin
                  ? '#FCE7EE'
                  : isImpacted
                    ? '#FEF9C3'
                    : '#FFFFFF'
                const borderCol = isOrigin
                  ? '#9F1239'
                  : isImpacted
                    ? '#CA8A04'
                    : 'rgba(20,36,30,0.16)'

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    {/* Soft selection pulse around origin card */}
                    {isOrigin && (
                      <rect
                        x="-81"
                        y="-34"
                        width="162"
                        height="68"
                        rx="15"
                        fill="none"
                        stroke="#9F1239"
                        strokeWidth="1.6"
                      >
                        <animate attributeName="opacity" values="0.7;0.15;0.7" dur="2.2s" repeatCount="indefinite" />
                      </rect>
                    )}

                    <rect
                      x="-76"
                      y="-29"
                      width="152"
                      height="58"
                      rx="11"
                      fill={tintBg}
                      stroke={borderCol}
                      strokeWidth={isOrigin || isImpacted ? 2 : 1.1}
                      filter="url(#cardShadow)"
                    />

                    {/* Flush top color strip */}
                    <rect
                      x="-75"
                      y="-28"
                      width="150"
                      height="4.5"
                      rx="2"
                      fill={accent}
                    />

                    {/* ID + Wave badge */}
                    <text
                      x="-64"
                      y="-9"
                      fill={accent}
                      className="font-mono text-[9.5px] font-semibold"
                    >
                      {node.id}
                    </text>
                    <text
                      x="64"
                      y="-9"
                      textAnchor="end"
                      fill={accent}
                      className="font-mono text-[8.5px] font-semibold"
                    >
                      {isOrigin ? 'ORIGIN' : isImpacted ? `WAVE ${depth}` : isConf ? 'VERIFIED' : 'OPEN'}
                    </text>

                    {/* Readable Title */}
                    <text
                      x="-64"
                      y="10"
                      className="fill-[#14241E] font-serif text-[15px]"
                    >
                      {node.short_label}
                    </text>
                    <text
                      x="-64"
                      y="22"
                      className="fill-[#64746C] font-mono text-[8.5px]"
                    >
                      {node.category}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Clean Color Legend */}
          <div className="flex flex-wrap items-center justify-center gap-5 border-t border-[#14241E]/10 bg-[#F2F1E8] px-4 py-2.5 font-mono text-[10px] text-[#3E4F47]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#9F1239]" /> Selected Origin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#CA8A04]" /> Impacted Downstream
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2F5D52]" /> Verified Quote
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#64746C]" /> Open / Unlinked
            </span>
          </div>
        </div>

        {/* Right: Change Impact Summary Card */}
        <aside className="xl:col-span-4 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] p-6 space-y-5 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#B84A27]" />
          <svg aria-hidden="true" viewBox="0 0 360 76" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-18 w-full opacity-50">
            <rect width="360" height="76" fill="#EAD6CB" opacity="0.45" />
            <path d="M-10,50 C110,18 220,66 370,28" fill="none" stroke="#B84A27" strokeWidth="1" opacity="0.28" />
          </svg>

          <div className="relative">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84A27]">
              Change Impact Analysis
            </div>
            <h2 className="mt-1 font-serif text-[30px] leading-tight text-[#14241E]">
              {selectedId || 'Select a Node'}
            </h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4C5C54]">
              {ripple?.alert_message || 'Click any requirement card on the chart to trace downstream impacts.'}
            </p>
          </div>

          <div className="relative grid grid-cols-3 gap-2 rounded-2xl border border-[#14241E]/10 bg-white/85 p-3 text-center">
            <div>
              <div className="font-mono text-[9.5px] text-[#64746C] uppercase">Impacted</div>
              <div className="font-serif text-[28px] leading-tight text-[#14241E]">{impactedCount}</div>
            </div>
            <div className="border-x border-[#14241E]/10">
              <div className="font-mono text-[9.5px] text-[#64746C] uppercase">Depth</div>
              <div className="font-serif text-[28px] leading-tight text-[#14241E]">{maxDepth}</div>
            </div>
            <div>
              <div className="font-mono text-[9.5px] text-[#64746C] uppercase">Risk</div>
              <div className="mt-1.5 font-mono text-[11px] font-semibold text-[#B84A27]">
                {impactedCount >= 3 ? 'HIGH' : impactedCount >= 1 ? 'MED' : 'LOW'}
              </div>
            </div>
          </div>

          <div className="relative space-y-2 max-h-[210px] overflow-y-auto">
            {impactedCount > 0 ? (
              ripple.impacted_ids.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className="w-full text-left flex items-center gap-2.5 rounded-xl border border-[#14241E]/10 bg-white/85 px-3 py-2.5 hover:border-[#B84A27]/50 transition"
                >
                  <AlertTriangle className="w-4 h-4 text-[#B84A27] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[#14241E] truncate">{id} · {nodeMap[id]?.short_label}</div>
                    <div className="font-mono text-[10px] text-[#64746C]">Wave {ripple.depth_map[id]} downstream</div>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-xl bg-[#DCECE4]/60 p-3 text-[12px] text-[#1B4332]">
                Leaf requirement — 0 downstream impacts.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSimulate}
            disabled={!selectedId || simulating}
            className="relative w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#14241E] py-2.5 text-[12.5px] font-semibold text-[#F6F5EE] hover:bg-[#9F1239] transition disabled:opacity-60"
          >
            <Sparkles className={`w-4 h-4 ${simulating ? 'animate-spin' : ''}`} />
            {simulating ? 'Simulating Ripple Wave…' : 'Run What-If Simulation'}
          </button>

          {simResult && (
            <div className="relative rounded-2xl border border-[#2F5D52]/30 bg-[#DCECE4]/65 p-3.5 space-y-2 text-[12px]">
              <div className="flex items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#1B4332]">
                <span>✓ Simulation Logged</span>
                <span>{simResult.timestamp}</span>
              </div>
              <p className="text-[#14241E] leading-snug">{simResult.message}</p>
              {onOpenAudit && (
                <button
                  type="button"
                  onClick={onOpenAudit}
                  className="font-mono text-[10.5px] font-semibold text-[#2F5D52] underline underline-offset-4 hover:text-[#14241E]"
                >
                  View entry in Audit Log →
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
