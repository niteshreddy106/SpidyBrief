import { useState } from 'react'
import { FileDown, Copy, Check, Mail, Printer } from 'lucide-react'

export function ExportSpecView({ brief, dnaCount, auditCount, onDownloadPdf }) {
  const [copied, setCopied] = useState(false)

  const confirmed = brief?.requirements?.filter((r) => r.status === 'CONFIRMED') || []
  const unclear = brief?.requirements?.filter((r) => r.status === 'UNCLEAR') || []
  const missing = brief?.requirements?.filter((r) => r.status === 'MISSING/TBC') || []

  const emailDraft = brief
    ? `Hi ${brief.client_name},\n\nThanks for sharing your project brief for "${brief.title}". Before our team starts building, could you confirm these open points so nothing is assumed?\n\n${(brief.clarification_questions || [])
        .map((q, i) => `${i + 1}. ${q}`)
        .join('\n')}\n\nBest regards,\nTeam WebWeavers`
    : ''

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(emailDraft)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 pt-4 pb-12">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14241E]/12 pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B84A27] flex items-center gap-1.5">
            <FileDown className="w-3.5 h-3.5" /> ReportLab Export · Print-Ready Spec
          </div>
          <h1 className="font-serif text-[44px] sm:text-[50px] leading-none text-[#14241E]">
            Export <em className="italic font-normal text-[#1F3A31]">Specification.</em>
          </h1>
          <p className="text-[13.5px] text-[#4C5C54]">
            Download a clean client-ready PDF with verified quotes, open decisions, missing questions, and full audit history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14241E]/15 bg-[#FAF9F3] px-4 py-2 text-[12px] font-medium text-[#14241E] hover:border-[#2F5D52] transition"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={!brief}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#14241E] px-5 py-2.5 text-[12.5px] font-semibold text-[#F6F5EE] hover:bg-[#2F5D52] transition disabled:opacity-40"
          >
            <FileDown className="w-4 h-4" /> Download PDF Spec
          </button>
        </div>
      </div>

      {/* 5 Flush-Top-Bar KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          { label: 'Confirmed', val: confirmed.length, bar: 'bg-[#2F5D52]', text: 'text-[#2F5D52]' },
          { label: 'Unclear', val: unclear.length, bar: 'bg-[#B45309]', text: 'text-[#B45309]' },
          { label: 'Missing / TBC', val: missing.length, bar: 'bg-[#B84A27]', text: 'text-[#B84A27]' },
          { label: 'Revisions', val: dnaCount, bar: 'bg-[#14241E]', text: 'text-[#14241E]' },
          { label: 'Audit Events', val: auditCount, bar: 'bg-[#5E8377]', text: 'text-[#2F5D52]' },
        ].map((kpi) => (
          <div key={kpi.label} className="relative overflow-hidden rounded-2xl border border-[#14241E]/12 bg-[#FAF9F3] p-4 pt-5">
            <span className={`absolute inset-x-0 top-0 h-[3px] ${kpi.bar}`} />
            <div className={`font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] ${kpi.text}`}>
              {kpi.label}
            </div>
            <div className="mt-1 font-serif text-[38px] leading-none text-[#14241E]">
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* 2-Column Spread: Live PDF Preview + Client Email Draft */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: White Paper PDF Sheet Preview */}
        <section className="xl:col-span-6 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] p-6 space-y-4 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#2F5D52]" />
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#2F5D52] font-semibold">
            Live Document Preview
          </div>
          <div className="rounded-xl border border-[#14241E]/12 bg-white p-6 shadow-sm space-y-4 text-[#14241E]">
            <div className="border-b-2 border-[#14241E] pb-3">
              <div className="font-serif text-[26px] leading-tight">
                {brief?.title || 'Project Specification'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#55655C]">
                Client: {brief?.client_name || '—'} · Generated by SpidyBrief
              </div>
            </div>

            <div className="space-y-1.5 text-[12px]">
              <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#2F5D52]">
                01 · Confirmed Scope (Verbatim)
              </div>
              {confirmed.slice(0, 4).map((r) => (
                <div key={r.id} className="leading-snug">
                  <strong>{r.id}:</strong> {r.title}
                </div>
              ))}
              {confirmed.length === 0 && <div className="italic text-[#64746C]">None confirmed yet.</div>}
            </div>

            <div className="space-y-1.5 text-[12px]">
              <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#B84A27]">
                02 · Open Clarifications
              </div>
              {missing.slice(0, 4).map((r) => (
                <div key={r.id} className="leading-snug">• {r.title}</div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Ready-to-Send Client Clarification Email */}
        <section className="xl:col-span-6 relative overflow-hidden rounded-3xl border border-[#14241E]/14 bg-[#FAF9F3] p-6 space-y-4 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#B84A27]" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84A27] font-semibold inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Ready-to-Send Client Email
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#14241E]/15 bg-white px-3.5 py-1 text-[11px] font-medium text-[#14241E] hover:border-[#2F5D52] transition"
            >
              {copied ? <Check className="w-3 h-3 text-[#2F5D52]" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy Email'}
            </button>
          </div>

          <pre className="whitespace-pre-wrap rounded-2xl border border-[#14241E]/10 bg-white/85 p-5 font-mono text-[12px] leading-relaxed text-[#1F332B]">
            {emailDraft || 'Analyze a brief first to draft client clarification questions.'}
          </pre>
        </section>
      </div>
    </div>
  )
}
