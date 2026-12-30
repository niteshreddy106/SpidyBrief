import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check,
  Copy,
  Plus,
  Send,
  MessageSquarePlus,
  GitBranch,
  Trash2,
} from 'lucide-react'
import { ExpiryClockBadge } from './ExpiryClockBadge'

export function RequirementsBoardView({
  brief,
  onSelectOption,
  onUpdateReq,
  onCreateReq,
  onDeleteReq,
  onAddAuditNote,
  onInspectRipple,
}) {
  const [filter, setFilter] = useState('ALL')
  const [selectedOptions, setSelectedOptions] = useState({})
  const [copiedId, setCopiedId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newReq, setNewReq] = useState({ title: '', description: '', status: 'MISSING/TBC' })
  const [loggingId, setLoggingId] = useState(null)
  const [answer, setAnswer] = useState('')

  const requirements = brief?.requirements || []
  const confirmed = requirements.filter((r) => r.status === 'CONFIRMED')
  const unclear = requirements.filter((r) => r.status === 'UNCLEAR')
  const missing = requirements.filter((r) => r.status === 'MISSING/TBC')

  const showCol = (col) => filter === 'ALL' || filter === col

  const copyQs = async (id, qs) => {
    try {
      await navigator.clipboard.writeText((qs || []).map((q, i) => `${i + 1}. ${q}`).join('\n'))
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1600)
    } catch {
      // ignore
    }
  }

  const logAnswer = async (id) => {
    if (!answer.trim()) return
    await onAddAuditNote({
      req_id: id,
      actor: 'Client Answer',
      event_type: 'CLIENT_ANSWER',
      severity: 'success',
      message: `Client clarified ${id}: "${answer.trim()}"`,
    })
    await onUpdateReq(id, {
      status: 'CONFIRMED',
      description: answer.trim(),
      reason: 'Resolved via client answer',
    })
    setAnswer('')
    setLoggingId(null)
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pt-4 pb-12">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14241E]/12 pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B84A27]">
            Scope Review Board · Resolve &amp; Approve
          </div>
          <h1 className="font-serif text-[44px] sm:text-[50px] leading-none text-[#14241E]">
            Requirements <em className="italic font-normal text-[#1F3A31]">Board.</em>
          </h1>
          <p className="text-[13.5px] text-[#4C5C54]">
            Review every item at a glance—confirm vague wording, copy client questions, or add custom scope.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#14241E] px-5 py-2.5 text-[12px] font-semibold text-[#F6F5EE] transition hover:bg-[#2F5D52]"
        >
          <Plus className="w-3.5 h-3.5" /> Add Requirement
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `All (${requirements.length})` },
          { id: 'CONFIRMED', label: `Confirmed (${confirmed.length})` },
          { id: 'UNCLEAR', label: `Unclear (${unclear.length})` },
          { id: 'MISSING/TBC', label: `Missing / TBC (${missing.length})` },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFilter(p.id)}
            className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition ${
              filter === p.id
                ? 'bg-[#14241E] text-[#F6F5EE]'
                : 'border border-[#14241E]/14 bg-[#FAF9F3] text-[#4C5C54] hover:text-[#14241E]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Inline Add Requirement Form */}
      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={async (e) => {
              e.preventDefault()
              if (!newReq.title.trim()) return
              await onCreateReq({ ...newReq, category: 'Custom' })
              setNewReq({ title: '', description: '', status: 'MISSING/TBC' })
              setShowAdd(false)
            }}
            className="overflow-hidden rounded-2xl border border-[#14241E]/12 bg-[#FAF9F3] p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 shadow-sm"
          >
            <input
              required
              placeholder="Requirement title…"
              value={newReq.title}
              onChange={(e) => setNewReq({ ...newReq, title: e.target.value })}
              className="md:col-span-4 rounded-full border border-[#14241E]/15 bg-white px-4 py-2 text-[12.5px] outline-none focus:border-[#2F5D52]"
            />
            <input
              placeholder="Description or acceptance criteria…"
              value={newReq.description}
              onChange={(e) => setNewReq({ ...newReq, description: e.target.value })}
              className="md:col-span-4 rounded-full border border-[#14241E]/15 bg-white px-4 py-2 text-[12.5px] outline-none focus:border-[#2F5D52]"
            />
            <select
              value={newReq.status}
              onChange={(e) => setNewReq({ ...newReq, status: e.target.value })}
              className="md:col-span-2 rounded-full border border-[#14241E]/15 bg-white px-3.5 py-2 text-[12px] outline-none"
            >
              <option value="MISSING/TBC">Missing / TBC</option>
              <option value="UNCLEAR">Unclear</option>
              <option value="CONFIRMED">Confirmed</option>
            </select>
            <button
              type="submit"
              className="md:col-span-2 rounded-full bg-[#2F5D52] text-[#F6F5EE] font-semibold text-[12.5px] py-2 hover:bg-[#14241E] transition"
            >
              Save Item
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* 3-Column Hairline-Ruled Editorial Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Column 1: CONFIRMED */}
        {showCol('CONFIRMED') && (
          <section className="relative overflow-hidden rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] shadow-[0_18px_45px_-28px_rgba(17,33,28,0.2)]">
            <span className="absolute inset-x-0 top-0 h-[3px] bg-[#2F5D52]" />
            <svg aria-hidden="true" viewBox="0 0 360 80" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-20 w-full opacity-55">
              <rect width="360" height="80" fill="#DCECE4" opacity="0.45" />
              <path d="M-10,54 C110,20 220,74 370,30" fill="none" stroke="#2F5D52" strokeWidth="1" opacity="0.28" />
            </svg>
            <div className="relative px-6 pt-6 pb-3 flex items-baseline justify-between border-b border-[#14241E]/10">
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#2F5D52]">
                ✓ Confirmed
              </h2>
              <span className="font-serif text-[26px] leading-none text-[#14241E]">{confirmed.length}</span>
            </div>

            <div className="relative divide-y divide-[#14241E]/10 px-6">
              {confirmed.map((req) => (
                <motion.article layout key={req.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#64746C]">
                      {req.id} · v{req.version}
                    </span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => onInspectRipple(req.id)} title="View dependencies" className="p-1 text-[#7D8C83] hover:text-[#2F5D52]">
                        <GitBranch className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => onDeleteReq(req.id)} title="Delete" className="p-1 text-[#7D8C83] hover:text-[#B84A27]">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-serif text-[22px] leading-snug text-[#14241E]">{req.title}</h3>
                  {req.quote ? (
                    <p className="font-serif italic text-[15px] leading-relaxed text-[#2F5D52] border-l-2 border-[#2F5D52]/35 pl-3">
                      &ldquo;{req.quote}&rdquo;
                    </p>
                  ) : (
                    <p className="text-[12.5px] text-[#4C5C54] leading-relaxed">{req.description}</p>
                  )}
                </motion.article>
              ))}
              {confirmed.length === 0 && (
                <p className="py-8 text-center text-[12.5px] italic font-serif text-[#64746C]">No confirmed items yet.</p>
              )}
            </div>
          </section>
        )}

        {/* Column 2: UNCLEAR */}
        {showCol('UNCLEAR') && (
          <section className="relative overflow-hidden rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] shadow-[0_18px_45px_-28px_rgba(17,33,28,0.2)]">
            <span className="absolute inset-x-0 top-0 h-[3px] bg-[#B45309]" />
            <svg aria-hidden="true" viewBox="0 0 360 80" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-20 w-full opacity-55">
              <rect width="360" height="80" fill="#FEF3C7" opacity="0.4" />
              <path d="M-10,60 C120,24 235,72 370,26" fill="none" stroke="#B45309" strokeWidth="1" opacity="0.25" />
            </svg>
            <div className="relative px-6 pt-6 pb-3 flex items-baseline justify-between border-b border-[#14241E]/10">
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#B45309]">
                ? Unclear · Pick Option
              </h2>
              <span className="font-serif text-[26px] leading-none text-[#14241E]">{unclear.length}</span>
            </div>

            <div className="relative divide-y divide-[#14241E]/10 px-6">
              {unclear.map((req) => {
                const chosen = selectedOptions[req.id] || req.intent_options?.[0]?.id
                return (
                  <motion.article layout key={req.id} className="py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-[#64746C]">{req.id} · v{req.version}</span>
                      <ExpiryClockBadge
                        expiresAt={req.expires_at}
                        expiryHours={req.expiry_hours}
                        onUpdateHours={(h) => onUpdateReq(req.id, { expiry_hours: h })}
                      />
                    </div>
                    <h3 className="font-serif text-[22px] leading-snug text-[#14241E]">{req.title}</h3>
                    <div className="space-y-1.5">
                      {(req.intent_options || []).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOptions((p) => ({ ...p, [req.id]: opt.id }))}
                          className={`w-full text-left rounded-full border px-3.5 py-2 text-[11.5px] transition ${
                            chosen === opt.id
                              ? 'border-[#2F5D52] bg-[#DCECE4]/70 text-[#14241E] font-medium'
                              : 'border-[#14241E]/12 bg-[#F6F5EE] text-[#4C5C54] hover:border-[#14241E]/30'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => chosen && onSelectOption(req.id, chosen)}
                      className="w-full rounded-full bg-[#14241E] py-2 text-[12px] font-semibold text-[#F6F5EE] hover:bg-[#2F5D52] transition"
                    >
                      Resolve as Confirmed →
                    </button>
                  </motion.article>
                )
              })}
              {unclear.length === 0 && (
                <p className="py-8 text-center text-[12.5px] italic font-serif text-[#2F5D52]">All unclear wording resolved.</p>
              )}
            </div>
          </section>
        )}

        {/* Column 3: MISSING / TBC */}
        {showCol('MISSING/TBC') && (
          <section className="relative overflow-hidden rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] shadow-[0_18px_45px_-28px_rgba(17,33,28,0.2)]">
            <span className="absolute inset-x-0 top-0 h-[3px] bg-[#B84A27]" />
            <svg aria-hidden="true" viewBox="0 0 360 80" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-20 w-full opacity-55">
              <rect width="360" height="80" fill="#EAD6CB" opacity="0.45" />
              <path d="M-10,50 C100,72 230,18 370,42" fill="none" stroke="#B84A27" strokeWidth="1" opacity="0.28" />
            </svg>
            <div className="relative px-6 pt-6 pb-3 flex items-baseline justify-between border-b border-[#14241E]/10">
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#B84A27]">
                ! Missing / TBC
              </h2>
              <span className="font-serif text-[26px] leading-none text-[#14241E]">{missing.length}</span>
            </div>

            <div className="relative divide-y divide-[#14241E]/10 px-6">
              {missing.map((req) => (
                <motion.article layout key={req.id} className="py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#64746C]">{req.id}</span>
                    <ExpiryClockBadge
                      expiresAt={req.expires_at}
                      expiryHours={req.expiry_hours}
                      onUpdateHours={(h) => onUpdateReq(req.id, { expiry_hours: h })}
                    />
                  </div>
                  <h3 className="font-serif text-[22px] leading-snug text-[#14241E]">{req.title}</h3>
                  <ol className="list-decimal list-inside space-y-1 text-[12px] leading-relaxed text-[#3D4E45]">
                    {(req.client_questions || []).map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => copyQs(req.id, req.client_questions)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/14 bg-[#F6F5EE] px-2.5 py-1 text-[11px] font-medium text-[#14241E] hover:border-[#2F5D52] transition"
                    >
                      {copiedId === req.id ? <Check className="w-3 h-3 text-[#2F5D52]" /> : <Copy className="w-3 h-3" />}
                      {copiedId === req.id ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(req.title)}&body=${encodeURIComponent((req.client_questions || []).join('\n'))}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/14 bg-[#F6F5EE] px-2.5 py-1 text-[11px] font-medium text-[#14241E] hover:border-[#2F5D52] transition"
                    >
                      <Send className="w-3 h-3" /> Email
                    </a>
                    <button
                      type="button"
                      onClick={() => setLoggingId(loggingId === req.id ? null : req.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#DCECE4] px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] hover:bg-[#C6DFD3] transition"
                    >
                      <MessageSquarePlus className="w-3 h-3" /> Log Answer
                    </button>
                  </div>
                  {loggingId === req.id && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        autoFocus
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="Paste client reply…"
                        className="flex-1 rounded-full border border-[#2F5D52]/40 bg-white px-3.5 py-1.5 text-[11.5px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => logAnswer(req.id)}
                        className="rounded-full bg-[#2F5D52] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#14241E] transition"
                      >
                        Confirm
                      </button>
                    </div>
                  )}
                </motion.article>
              ))}
              {missing.length === 0 && (
                <p className="py-8 text-center text-[12.5px] italic font-serif text-[#2F5D52]">Zero missing gaps remaining.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
