import { useMemo, useState } from 'react'
import { FileDown, Printer, Link2, Check, Search, PlusCircle } from 'lucide-react'

export function AuditLogView({ brief, auditEntries, onSearch, onAddNote, onDownloadPdf }) {
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')
  const [reqId, setReqId] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)

  const confirmed = useMemo(() => (brief?.requirements || []).filter((r) => r.status === 'CONFIRMED'), [brief])
  const missing = useMemo(() => (brief?.requirements || []).filter((r) => r.status === 'MISSING/TBC'), [brief])

  const submitNote = async (e) => {
    e.preventDefault()
    if (!note.trim()) return
    await onAddNote({ req_id: reqId || null, actor: 'Client Answer', event_type: 'CLIENT_ANSWER', severity: 'success', message: note.trim() })
    setNote('')
    setReqId('')
  }

  return (
    <div className="mx-auto max-w-[1300px] space-y-6 pt-4 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14241E]/12 pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B84A27]">
            Decision Archaeology · ReportLab PDF Export
          </div>
          <h1 className="mt-1 font-serif text-[42px] leading-none text-[#14241E]">
            Audit Log &amp; Specification PDF
          </h1>
        </div>
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={!brief}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#14241E] px-5 py-2.5 text-[12.5px] font-semibold text-[#F6F5EE] hover:bg-[#2F5D52] transition"
        >
          <FileDown className="w-4 h-4" /> Download PDF Spec
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Timeline with flush sage bar & watercolor header */}
        <section className="xl:col-span-6 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] p-6 space-y-4 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#2F5D52]" />
          <svg aria-hidden="true" viewBox="0 0 500 72" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-18 w-full opacity-50">
            <rect width="500" height="72" fill="#DCECE4" opacity="0.45" />
            <path d="M-10,48 C150,18 320,66 510,24" fill="none" stroke="#2F5D52" strokeWidth="1" opacity="0.28" />
          </svg>
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[#14241E]/10 pb-3">
            <h2 className="font-serif text-[26px] text-[#14241E]">Append-Only Timeline</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#7D8C83]" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  onSearch(e.target.value)
                }}
                placeholder="Search logs…"
                className="rounded-full border border-[#14241E]/15 bg-white pl-8 pr-3 py-1.5 text-[12px] outline-none focus:border-[#2F5D52]"
              />
            </div>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {auditEntries.map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-[#14241E]/10 bg-white/85 p-3.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#55655C]">
                  <span className="font-semibold text-[#2F5D52]">
                    {entry.event_type} {entry.req_id ? `· ${entry.req_id}` : ''}
                  </span>
                  <span>{entry.timestamp.slice(11, 16)} UTC</span>
                </div>
                <p className="text-[12.5px] text-[#14241E]">{entry.message}</p>
                <div className="text-[10.5px] text-[#64746C]">{entry.actor}</div>
              </div>
            ))}
          </div>

          <form onSubmit={submitNote} className="flex flex-col sm:flex-row gap-2 border-t border-[#14241E]/10 pt-3">
            <select value={reqId} onChange={(e) => setReqId(e.target.value)} className="rounded-full border border-[#14241E]/15 bg-white px-3 py-1.5 font-mono text-[11px] outline-none">
              <option value="">General</option>
              {(brief?.requirements || []).map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}
            </select>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Record a client answer or decision…" className="flex-1 rounded-full border border-[#14241E]/15 bg-white px-4 py-1.5 text-[12px] outline-none" />
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-full bg-[#2F5D52] px-4 py-1.5 text-[12px] font-semibold text-white">
              <PlusCircle className="w-3.5 h-3.5" /> Log
            </button>
          </form>
        </section>

        {/* Right: Crisp Paper Spec Preview with flush terracotta bar & wash */}
        <section className="xl:col-span-6 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] p-6 space-y-4 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#B84A27]" />
          <svg aria-hidden="true" viewBox="0 0 500 72" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-18 w-full opacity-50">
            <rect width="500" height="72" fill="#EAD6CB" opacity="0.45" />
            <path d="M-10,50 C160,20 340,66 510,24" fill="none" stroke="#B84A27" strokeWidth="1" opacity="0.28" />
          </svg>
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[#14241E]/10 pb-3">
            <h2 className="font-serif text-[26px] text-[#14241E]">Specification Preview</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href)
                    setCopiedLink(true)
                    setTimeout(() => setCopiedLink(false), 1600)
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-white px-3 py-1 text-[11px] font-medium text-[#14241E]"
              >
                {copiedLink ? <Check className="w-3 h-3 text-[#2F5D52]" /> : <Link2 className="w-3 h-3" />}
                {copiedLink ? 'Copied' : 'Share'}
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-white px-3 py-1 text-[11px] font-medium text-[#14241E]">
                <Printer className="w-3 h-3" /> Print
              </button>
            </div>
          </div>

          <div className="mx-auto max-w-md rounded-xl border border-[#14241E]/12 bg-white p-6 shadow-md space-y-4 text-[#14241E]">
            <div className="border-b border-[#14241E]/20 pb-3">
              <div className="font-serif text-[22px] leading-tight">SpidyBrief · Project Specification</div>
              <div className="mt-0.5 text-[11px] text-[#4C5C54]">{brief?.title} · Team WebWeavers</div>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#2F5D52] font-semibold">1. Confirmed Scope</div>
              {confirmed.slice(0, 3).map((r) => (
                <div key={r.id}><strong>{r.id}:</strong> {r.title}</div>
              ))}
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#B84A27] font-semibold">2. Open Questions (Missing / TBC)</div>
              {missing.slice(0, 3).map((r) => (
                <div key={r.id}>• {r.title}</div>
              ))}
            </div>
            <div className="pt-2 border-t border-[#14241E]/10 font-mono text-[9.5px] text-[#64746C] text-center">
              Generated via ReportLab · {auditEntries.length} audit events logged
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
