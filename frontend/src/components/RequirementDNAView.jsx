import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { History, ArrowRight, CheckCircle2, HelpCircle, AlertOctagon } from 'lucide-react'

function StatusBadge({ status }) {
  if (status === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCECE4] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1B4332]">
        <CheckCircle2 className="w-3 h-3" /> CONFIRMED
      </span>
    )
  }
  if (status === 'UNCLEAR') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#92400E]">
        <HelpCircle className="w-3 h-3" /> UNCLEAR
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBECE6] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9A3412]">
      <AlertOctagon className="w-3 h-3" /> MISSING / TBC
    </span>
  )
}

function formatChangeLabel(changeType) {
  const map = {
    CREATED_V1: 'Initial Extract',
    OPTION_SELECTED: 'Option Resolved',
    HUMAN_EDIT: 'Edited Manually',
    HUMAN_CREATED: 'Added Manually',
  }
  return map[changeType] || changeType.replaceAll('_', ' ')
}

export function RequirementDNAView({ brief, dnaEntries = [] }) {
  const [selectedReqId, setSelectedReqId] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const grouped = useMemo(() => {
    const map = {}
    for (const entry of dnaEntries) {
      if (!map[entry.req_id]) map[entry.req_id] = []
      map[entry.req_id].push(entry)
    }
    return map
  }, [dnaEntries])

  const reqIds = useMemo(() => Object.keys(grouped).sort(), [grouped])

  const visibleIds = useMemo(() => {
    return reqIds.filter((id) => {
      if (selectedReqId !== 'ALL' && id !== selectedReqId) return false
      if (statusFilter !== 'ALL') {
        const latest = grouped[id][grouped[id].length - 1]
        if (latest?.new_status !== statusFilter) return false
      }
      return true
    })
  }, [reqIds, selectedReqId, statusFilter, grouped])

  const confirmedCount = reqIds.filter(
    (id) => grouped[id][grouped[id].length - 1]?.new_status === 'CONFIRMED',
  ).length
  const editedCount = dnaEntries.filter((e) => e.version > 1).length

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pt-4 pb-12">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14241E]/12 pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B84A27] flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Change Tracking · Revision Lineage
          </div>
          <h1 className="font-serif text-[44px] sm:text-[50px] leading-none text-[#14241E]">
            Version <em className="italic font-normal text-[#1F3A31]">History.</em>
          </h1>
          <p className="text-[13.5px] text-[#4C5C54]">
            Every edit, resolved option, and quote verification is recorded from initial extract through final sign-off.
          </p>
        </div>

        <select
          value={selectedReqId}
          onChange={(e) => setSelectedReqId(e.target.value)}
          aria-label="Filter by requirement"
          className="rounded-full border border-[#14241E]/15 bg-[#FAF9F3] px-4 py-2 font-mono text-[11.5px] text-[#14241E] outline-none focus:border-[#2F5D52] cursor-pointer"
        >
          <option value="ALL">All Requirements ({reqIds.length})</option>
          {reqIds.map((id) => {
            const req = brief?.requirements?.find((r) => r.id === id)
            return (
              <option key={id} value={id}>
                {id} — {req?.title || 'Removed'} ({grouped[id].length}v)
              </option>
            )
          })}
        </select>
      </div>

      {/* 3 Flush-Top-Bar Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Requirements Tracked', count: reqIds.length, sub: 'Unique REQ IDs', bar: 'bg-[#2F5D52]', text: 'text-[#2F5D52]' },
          { label: 'Total Revisions Logged', count: dnaEntries.length, sub: `${editedCount} post-extract updates`, bar: 'bg-[#B45309]', text: 'text-[#B45309]' },
          { label: 'Currently Confirmed', count: confirmedCount, sub: 'Quote-backed or resolved', bar: 'bg-[#B84A27]', text: 'text-[#B84A27]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="relative overflow-hidden rounded-2xl border border-[#14241E]/12 bg-[#FAF9F3] p-5 pt-6"
          >
            <span className={`absolute inset-x-0 top-0 h-[3px] ${stat.bar}`} />
            <div className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${stat.text}`}>
              {stat.label}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <div className="font-serif text-[44px] leading-none text-[#14241E]">{stat.count}</div>
              <span className="font-serif italic text-[12px] text-[#64746C]">{stat.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `All (${reqIds.length})` },
          { id: 'CONFIRMED', label: `Confirmed (${confirmedCount})` },
          { id: 'UNCLEAR', label: 'Unclear' },
          { id: 'MISSING/TBC', label: 'Missing / TBC' },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setStatusFilter(p.id)}
            className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition ${
              statusFilter === p.id
                ? 'bg-[#14241E] text-[#F6F5EE]'
                : 'border border-[#14241E]/14 bg-[#FAF9F3] text-[#4C5C54] hover:text-[#14241E]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Revision Lineage Folio Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {visibleIds.map((reqId, idx) => {
          const versions = grouped[reqId]
          const latest = versions[versions.length - 1]
          const liveReq = brief?.requirements?.find((r) => r.id === reqId)
          const isConf = latest.new_status === 'CONFIRMED'
          const isUnc = latest.new_status === 'UNCLEAR'
          const barColor = isConf ? 'bg-[#2F5D52]' : isUnc ? 'bg-[#B45309]' : 'bg-[#B84A27]'
          const washFill = isConf ? '#DCECE4' : isUnc ? '#FEF3C7' : '#EAD6CB'
          const dotColor = isConf ? 'bg-[#2F5D52]' : isUnc ? 'bg-[#B45309]' : 'bg-[#B84A27]'

          return (
            <motion.article
              key={reqId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.03, 0.2) }}
              whileHover={{ y: -2 }}
              className="relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] shadow-[0_18px_45px_-28px_rgba(17,33,28,0.2)] transition hover:border-[#14241E]/28"
            >
              <span className={`absolute inset-x-0 top-0 h-[3px] ${barColor}`} />
              <svg
                aria-hidden="true"
                viewBox="0 0 500 68"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full opacity-50"
              >
                <rect width="500" height="68" fill={washFill} opacity="0.45" />
                <path d="M-10,48 C150,18 330,66 510,24" fill="none" stroke="#14241E" strokeWidth="0.9" opacity="0.16" />
              </svg>

              {/* Card Header */}
              <div className="relative px-6 pt-6 pb-4 border-b border-[#14241E]/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#14241E] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F6F5EE]">
                    {reqId}
                  </span>
                  <StatusBadge status={latest.new_status} />
                </div>

                <h2 className="font-serif text-[25px] leading-snug text-[#14241E]">
                  {liveReq?.title || latest?.snapshot?.title || reqId}
                </h2>

                {/* Compact Horizontal Version Track */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {versions.map((v, vi) => (
                    <div key={v.id} className="inline-flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14241E]/12 bg-white px-2.5 py-0.5 font-mono text-[10px] text-[#14241E]">
                        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                        <strong>v{v.version}</strong>
                        <span className="text-[#64746C]">{formatChangeLabel(v.change_type)}</span>
                      </span>
                      {vi < versions.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-[#839188]" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Hairline-Divided Revision Entries */}
              <div className="relative divide-y divide-[#14241E]/10 px-6">
                {versions.map((v) => (
                  <div key={v.id} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#64746C]">
                      <span className="font-semibold text-[#14241E]">
                        v{v.version} · {formatChangeLabel(v.change_type)}
                      </span>
                      <span>
                        {v.actor} · {v.timestamp.replace('T', ' ').slice(0, 16)} UTC
                      </span>
                    </div>

                    <p className="text-[12.5px] leading-relaxed text-[#3D4E45]">
                      {v.summary}
                    </p>

                    {v.selected_option && (
                      <div className="inline-flex items-center rounded-full bg-[#DCECE4]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#1B4332]">
                        Selected: {v.selected_option}
                      </div>
                    )}

                    {v.quote && (
                      <p className="font-serif italic text-[15px] leading-relaxed text-[#2F5D52] border-l-2 border-[#2F5D52]/35 pl-3">
                        &ldquo;{v.quote}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.article>
          )
        })}

        {visibleIds.length === 0 && (
          <div className="lg:col-span-2 rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] p-12 text-center font-serif italic text-[18px] text-[#64746C]">
            No version entries match this filter.
          </div>
        )}
      </div>
    </div>
  )
}
