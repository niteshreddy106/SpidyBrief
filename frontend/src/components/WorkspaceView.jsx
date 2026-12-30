import { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check,
  Copy,
  FileDown,
  ArrowRight,
  GitBranch,
  Dna,
  History,
  CheckCircle2,
  HelpCircle,
  AlertOctagon,
  Pencil,
  Eye,
  Trash2,
  Mic,
  MicOff,
} from 'lucide-react'
import { ExpiryClockBadge } from './ExpiryClockBadge'
import { ProjectBlueprintSection } from './ProjectBlueprintSection'

export function WorkspaceView({
  brief,
  rawText,
  onRawTextChange,
  samples,
  onLoadSample,
  onAnalyze,
  analyzing,
  onSelectOption,
  onUpdateReq,
  onDeleteReq,
  onInspectRipple,
  onDownloadPdf,
  onNavigateTab,
  dnaEntries = [],
  auditEntries = [],
}) {
  const [editMode, setEditMode] = useState(false)
  const [filter, setFilter] = useState('ALL')
  const [copiedQuestions, setCopiedQuestions] = useState(false)
  const [copiedBrief, setCopiedBrief] = useState(false)
  const [hoveredReqId, setHoveredReqId] = useState(null)
  const [editingReqId, setEditingReqId] = useState(null)
  const [editDraft, setEditDraft] = useState({ title: '', description: '', status: 'CONFIRMED' })
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const recognitionRef = useRef(null)
  const voiceErrorRef = useRef(false)

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (!SpeechRecognition) {
      setVoiceNote('Voice dictation is not supported in this browser/pane — open http://localhost:5174 in Chrome or Edge.')
      setTimeout(() => setVoiceNote(''), 5000)
      return
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore stop errors
      }
      setListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = true
    recognition.maxAlternatives = 1
    voiceErrorRef.current = false

    const baseText = rawText.trim() ? `${rawText.trim()} ` : ''

    recognition.onstart = () => {
      setListening(true)
      setVoiceNote('Listening… speak your client message, then click the mic to stop.')
    }
    recognition.onresult = (event) => {
      let finals = ''
      let interim = ''
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i]
        if (res.isFinal) {
          finals += `${res[0].transcript} `
        } else {
          interim += res[0].transcript
        }
      }
      const combined = `${baseText}${finals}${interim}`.trim()
      if (combined) onRawTextChange(combined)
    }
    recognition.onerror = (event) => {
      voiceErrorRef.current = true
      setListening(false)
      const errMap = {
        'not-allowed': 'Microphone blocked — allow mic permission in Chrome/Edge or open http://localhost:5174 in a full browser tab.',
        'service-not-allowed': 'Speech service unavailable in this embedded preview — open http://localhost:5174 in Chrome or Edge.',
        'no-speech': 'No speech heard. Click the mic and speak clearly.',
        'audio-capture': 'No microphone detected on this device.',
        network: 'Network error contacting browser speech service.',
      }
      setVoiceNote(errMap[event.error] || `Voice error (${event.error}). Try opening in Chrome or Edge.`)
      setTimeout(() => setVoiceNote(''), 5500)
    }
    recognition.onend = () => {
      setListening(false)
      if (!voiceErrorRef.current) setVoiceNote('')
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch (err) {
      voiceErrorRef.current = true
      setListening(false)
      setVoiceNote(err?.message || 'Could not start microphone.')
      setTimeout(() => setVoiceNote(''), 4500)
    }
  }

  const requirements = brief?.requirements || []
  const confirmedList = useMemo(() => requirements.filter((r) => r.status === 'CONFIRMED'), [requirements])
  const unclearList = useMemo(() => requirements.filter((r) => r.status === 'UNCLEAR'), [requirements])
  const missingList = useMemo(() => requirements.filter((r) => r.status === 'MISSING/TBC'), [requirements])

  const visibleReqs = useMemo(() => {
    if (filter === 'ALL') return requirements
    return requirements.filter((r) => r.status === filter)
  }, [requirements, filter])

  const lines = useMemo(() => (brief?.raw_text || rawText || '').split('\n'), [brief?.raw_text, rawText])

  const handleCopyBrief = async () => {
    if (!brief) return
    const md = [
      `# ${brief.title}`,
      `Client: ${brief.client_name}`,
      '',
      `## Confirmed (${confirmedList.length})`,
      ...confirmedList.map((r) => `- **${r.id} ${r.title}** — "${r.quote || r.description}"`),
      '',
      `## Unclear (${unclearList.length})`,
      ...unclearList.map((r) => `- **${r.id} ${r.title}**`),
      '',
      `## Missing / TBC Questions (${missingList.length})`,
      ...(brief.clarification_questions || []).map((q, i) => `${i + 1}. ${q}`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(md)
      setCopiedBrief(true)
      setTimeout(() => setCopiedBrief(false), 2000)
    } catch {
      // ignore
    }
  }

  const handleCopyQuestions = async () => {
    const qs = brief?.clarification_questions || []
    const text = qs.length
      ? qs.map((q, i) => `${i + 1}. ${q}`).join('\n')
      : 'No open clarification questions.'
    try {
      await navigator.clipboard.writeText(text)
      setCopiedQuestions(true)
      setTimeout(() => setCopiedQuestions(false), 2000)
    } catch {
      // ignore
    }
  }

  const handleHeroSubmit = (e) => {
    e.preventDefault()
    onAnalyze()
    const el = document.getElementById('sb-analysis-section')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const renderHighlightedLines = () =>
    lines.map((line, i) => {
      const matchConf = confirmedList.find(
        (r) => r.quote && line.includes(r.quote.slice(0, Math.min(22, r.quote.length))),
      )
      const matchUnc = unclearList.find((r) =>
        r.vague_terms?.some((t) => line.toLowerCase().includes(t)),
      )

      return (
        <div key={i} className="flex items-start gap-3">
          <span className="w-5 shrink-0 select-none text-right font-mono text-[11px] leading-[1.85] text-[#839188]">
            {String(i + 1).padStart(2, '0')}
          </span>
          <div className="flex-1 space-y-1">
            <p className="font-mono text-[12.5px] leading-[1.7] text-[#14241E]">
              {matchUnc ? (
                <span
                  className={`rounded px-1.5 py-0.5 text-[#78350F] border-b transition cursor-pointer ${
                    hoveredReqId === matchUnc.id
                      ? 'bg-[#FDE68A] border-[#B45309] ring-1 ring-[#B45309]/40'
                      : 'bg-[#FEF3C7] border-[#D97706]/50'
                  }`}
                  onMouseEnter={() => setHoveredReqId(matchUnc.id)}
                  onMouseLeave={() => setHoveredReqId(null)}
                >
                  {line}
                </span>
              ) : matchConf ? (
                <span
                  className={`rounded px-1.5 py-0.5 text-[#143329] border-b transition cursor-pointer ${
                    hoveredReqId === matchConf.id
                      ? 'bg-[#BFE0D0] border-[#2F5D52] ring-1 ring-[#2F5D52]/40'
                      : 'bg-[#DCECE4] border-[#2F5D52]/40'
                  }`}
                  onMouseEnter={() => setHoveredReqId(matchConf.id)}
                  onMouseLeave={() => setHoveredReqId(null)}
                >
                  {line}
                </span>
              ) : (
                line
              )}
            </p>
            {(matchConf || matchUnc) && (
              <div>
                {matchUnc ? (
                  <span className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#B45309]">
                    ? {matchUnc.id} · vague wording flagged
                  </span>
                ) : (
                  <span className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#2F5D52]">
                    ✓ {matchConf.id} · exact quote verified
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )
    })

  return (
    <div className="-mt-6">
      {/* ==================== DISPATCH-STYLE CENTERED EDITORIAL HERO ==================== */}
      <section className="relative -mx-4 lg:-mx-6 overflow-hidden border-b border-[#14241E]/12 bg-[#E5E7DC]">
        {/* Bespoke painterly sage-teal & terracotta horizon SVG (0ms load, crisp 4K) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 520"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="skyWash" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E6E8DD" />
              <stop offset="56%" stopColor="#E2E5D9" />
              <stop offset="68%" stopColor="#C9D3C7" />
              <stop offset="100%" stopColor="#3B6356" />
            </linearGradient>
            <linearGradient id="seaWash" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5D8074" />
              <stop offset="35%" stopColor="#3E675A" />
              <stop offset="100%" stopColor="#204037" />
            </linearGradient>
            <linearGradient id="terraLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B84A27" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#B84A27" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#94391C" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="terraRight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94391C" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#B84A27" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#B84A27" stopOpacity="0.08" />
            </linearGradient>
            <filter id="paperGrain" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.05" />
              </feComponentTransfer>
            </filter>
          </defs>

          <rect width="1440" height="520" fill="url(#skyWash)" />

          {/* Soft organic terracotta atmospheric wash above horizon (no hard oval edges) */}
          <defs>
            <radialGradient id="mistWash" cx="50%" cy="68%" r="48%">
              <stop offset="0%" stopColor="#C86842" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#D38A67" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E5E7DC" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="horizonFade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E5E7DC" stopOpacity="0.92" />
              <stop offset="58%" stopColor="#E5E7DC" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="1440" height="440" fill="url(#mistWash)" />

          {/* Layered painterly sage-teal ocean ridges */}
          <path d="M0,368 C220,354 460,378 720,366 C980,354 1220,376 1440,362 L1440,520 L0,520 Z" fill="url(#seaWash)" />
          <path d="M0,396 C260,382 520,412 800,394 C1040,378 1260,404 1440,388 L1440,520 L0,520 Z" fill="#2A4D43" opacity="0.58" />
          <path d="M0,434 C300,416 560,452 840,434 C1120,418 1290,442 1440,428 L1440,520 L0,520 Z" fill="#1B362E" opacity="0.48" />
          <path d="M0,474 C380,458 720,486 1080,468 C1260,460 1360,472 1440,466 L1440,520 L0,520 Z" fill="#122721" opacity="0.42" />

          {/* Delicate woven terracotta editorial ribbons below the horizon */}
          <path d="M-20,366 C260,366 500,444 720,416" fill="none" stroke="url(#terraLeft)" strokeWidth="2.4" opacity="0.92" />
          <path d="M60,378 C330,404 540,464 720,416" fill="none" stroke="url(#terraLeft)" strokeWidth="1.35" opacity="0.65" />
          <path d="M180,364 C400,378 555,402 720,416" fill="none" stroke="url(#terraLeft)" strokeWidth="1" opacity="0.48" />

          <path d="M1460,366 C1180,366 940,444 720,416" fill="none" stroke="url(#terraRight)" strokeWidth="2.4" opacity="0.92" />
          <path d="M1380,378 C1110,404 900,464 720,416" fill="none" stroke="url(#terraRight)" strokeWidth="1.35" opacity="0.65" />
          <path d="M1260,364 C1040,378 885,402 720,416" fill="none" stroke="url(#terraRight)" strokeWidth="1" opacity="0.48" />

          {/* Small subtle floating requirement dots along the woven threads */}
          <circle cx="420" cy="406" r="3" fill="#F6F5EE" stroke="#2F5D52" strokeWidth="1.4" opacity="0.85" />
          <circle cx="1020" cy="406" r="3" fill="#F6F5EE" stroke="#B84A27" strokeWidth="1.4" opacity="0.85" />
          <circle cx="560" cy="422" r="2.2" fill="#F6F5EE" opacity="0.7" />
          <circle cx="880" cy="422" r="2.2" fill="#F6F5EE" opacity="0.7" />

          {/* Center woven nexus dot with subtle gentle pulse */}
          <circle cx="720" cy="416" r="18" fill="none" stroke="#B84A27" strokeWidth="0.9" opacity="0.45">
            <animate attributeName="r" values="14;26;14" dur="4.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.5;0.12;0.5" dur="4.2s" repeatCount="indefinite" />
          </circle>
          <circle cx="720" cy="416" r="6" fill="#F6F5EE" stroke="#B84A27" strokeWidth="2.2" />

          {/* Subtle vintage paper grain overlay */}
          <rect width="1440" height="520" filter="url(#paperGrain)" />
        </svg>

        <div className="relative z-10 mx-auto max-w-3xl px-6 pt-16 pb-40 sm:pt-20 sm:pb-48 text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#4C5C54]"
          >
            SpidyBrief · Verbatim Brief Review &amp; Scope Clarity
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.45 }}
            className="font-serif text-[52px] sm:text-[72px] leading-[0.96] tracking-[-0.015em] text-[#14241E]"
          >
            The briefs worth
            <br />
            <em className="italic font-normal text-[#1F3A31]">building from.</em>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mx-auto max-w-lg text-[14.5px] leading-relaxed text-[#3D4E45]"
          >
            Paste any messy client message. We separate verified facts, vague wording, and missing scope—plus map out the complete work breakdown—so nobody has to guess.
          </motion.p>

          {/* Single Centered Dispatch-Style Input Pill */}
          <motion.form
            onSubmit={handleHeroSubmit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-[#14241E]/18 bg-[#F8F7F1]/92 p-1.5 pl-5 shadow-[0_14px_38px_-14px_rgba(17,33,28,0.28)] backdrop-blur-md"
          >
            <input
              type="text"
              value={rawText.replace(/\n+/g, ' ')}
              onChange={(e) => onRawTextChange(e.target.value)}
              placeholder="Paste or speak a client request, e.g. Build an e-commerce website…"
              className="flex-1 bg-transparent pr-2 text-[13.5px] text-[#14241E] placeholder-[#7B887F] outline-none min-w-0 truncate"
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={listening ? 'Stop voice dictation' : 'Speak client brief (Voice to Text)'}
              aria-label={listening ? 'Stop voice dictation' : 'Start voice dictation'}
              className={`shrink-0 flex h-9 w-9 items-center justify-center rounded-full border transition ${
                listening
                  ? 'border-[#B84A27] bg-[#B84A27] text-white animate-pulse'
                  : 'border-[#14241E]/15 bg-white text-[#14241E] hover:border-[#2F5D52] hover:text-[#2F5D52]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <motion.button
              type="submit"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={analyzing || rawText.trim().length < 5}
              className="shrink-0 rounded-full bg-[#14241E] px-5 py-2.5 text-[12.5px] font-semibold text-[#F6F5EE] transition hover:bg-[#2F5D52] disabled:opacity-50"
            >
              {analyzing ? 'Analyzing…' : 'Analyze →'}
            </motion.button>
          </motion.form>

          {voiceNote && (
            <div className="mx-auto inline-block rounded-full border border-[#B84A27]/30 bg-[#FBECE6]/95 px-4 py-1.5 font-mono text-[10.5px] font-medium text-[#7F1D1D] shadow-sm backdrop-blur-sm">
              {voiceNote}
            </div>
          )}

          {/* Subtle quick sample links */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-[#F6F5EE]/75 border border-[#14241E]/10 px-3.5 py-1 text-[11px] text-[#4C5C54] backdrop-blur-sm">
            <span className="italic font-serif text-[13px] text-[#14241E]">Try a sample:</span>
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onLoadSample(s)}
                className="font-mono text-[10px] underline decoration-[#B84A27]/50 underline-offset-4 hover:text-[#B84A27] transition"
              >
                {s.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ANALYSIS SECTION BELOW THE FOLD ==================== */}
      <div id="sb-analysis-section" className="mx-auto max-w-[1300px] pt-12 pb-8 space-y-8">
        {/* 3 Calm Editorial Metric Columns with clean flush top accent bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Confirmed · Verbatim Quote', sub: 'Backed by exact client text', count: confirmedList.length, bar: 'bg-[#2F5D52]', text: 'text-[#2F5D52]', filterKey: 'CONFIRMED' },
            { label: 'Unclear · Needs Decision', sub: 'Click options to lock scope', count: unclearList.length, bar: 'bg-[#B45309]', text: 'text-[#B45309]', filterKey: 'UNCLEAR' },
            { label: 'Missing / TBC · Client Questions', sub: 'Auto-drafted for sign-off', count: missingList.length, bar: 'bg-[#B84A27]', text: 'text-[#B84A27]', filterKey: 'MISSING/TBC' },
          ].map((stat) => (
            <motion.button
              key={stat.filterKey}
              type="button"
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              onClick={() => {
                setFilter(filter === stat.filterKey ? 'ALL' : stat.filterKey)
                document.getElementById('sb-requirements-index')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className={`relative overflow-hidden rounded-2xl border bg-[#F6F5EE] p-5 pt-6 text-left transition hover:shadow-[0_14px_30px_-18px_rgba(17,33,28,0.28)] ${
                filter === stat.filterKey ? 'border-[#14241E]/40 ring-1 ring-[#14241E]/15' : 'border-[#14241E]/12'
              }`}
            >
              <span className={`absolute inset-x-0 top-0 h-[3px] ${stat.bar}`} />
              <div className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${stat.text}`}>
                {stat.label}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="font-serif text-[48px] leading-none text-[#14241E]">
                  {stat.count}
                </div>
                <span className="text-[11.5px] italic font-serif text-[#64746C]">
                  {stat.sub}
                </span>
              </div>
            </motion.button>
          ))}
        </div>

        {/* 2-Column Editorial Magazine Spread: Source Letter vs. Ruled Requirements Index */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
          {/* Left: Original Client Message — Styled as a Literary Letter Folio */}
          <section className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] p-6 sm:p-7 space-y-5 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
            {/* Soft matching sage & terracotta watercolor header wash SVG */}
            <svg aria-hidden="true" viewBox="0 0 420 96" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full opacity-55">
              <defs>
                <linearGradient id="cardSageWash" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D7E1D6" stopOpacity="0.9" />
                  <stop offset="55%" stopColor="#E6E7DC" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#FAF9F3" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect width="420" height="96" fill="url(#cardSageWash)" />
              <path d="M-10,58 C95,28 190,82 320,38 C365,24 400,32 430,22" fill="none" stroke="#2F5D52" strokeWidth="1" opacity="0.28" />
              <path d="M-10,72 C120,44 215,92 430,44" fill="none" stroke="#B84A27" strokeWidth="0.9" opacity="0.24" />
            </svg>

            <div className="relative flex items-start justify-between gap-2 border-b border-[#14241E]/12 pb-4">
              <div>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#2F5D52]">
                  § 01 · Source of Truth
                </div>
                <h2 className="mt-1 font-serif text-[32px] leading-none text-[#14241E]">
                  Original Client Message
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-[#14241E]/15 bg-[#F6F5EE] px-3 py-1 text-[11px] font-medium text-[#14241E] hover:border-[#2F5D52] transition"
              >
                {editMode ? <Eye className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}
                {editMode ? 'Highlights' : 'Edit'}
              </button>
            </div>

            {/* Clean left-ruled literary folio (no nested heavy box) */}
            <div className="relative border-l-2 border-[#2F5D52]/55 pl-5 py-1 space-y-3.5">
              {editMode ? (
                <textarea
                  rows={6}
                  value={rawText}
                  onChange={(e) => onRawTextChange(e.target.value)}
                  className="w-full resize-y bg-transparent font-mono text-[12.5px] leading-relaxed text-[#14241E] outline-none"
                />
              ) : (
                renderHighlightedLines()
              )}
            </div>

            {editMode && (
              <button
                type="button"
                onClick={() => {
                  setEditMode(false)
                  onAnalyze()
                }}
                disabled={analyzing}
                className="w-full rounded-full bg-[#14241E] py-2.5 text-[12.5px] font-semibold text-[#F6F5EE] hover:bg-[#2F5D52] transition"
              >
                {analyzing ? 'Verifying Quotes…' : 'Re-Analyze Message'}
              </button>
            )}

            {brief?.omitted_areas?.length > 0 && (
              <div className="border-t border-[#14241E]/10 pt-4 space-y-1.5">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#B84A27]">
                  Unstated / Omitted Areas
                </div>
                <p className="font-serif italic text-[17px] leading-snug text-[#5F210E]">
                  {brief.omitted_areas.join(' · ')}
                </p>
              </div>
            )}
          </section>

          {/* Right: Structured Brief — Clean Hairline-Ruled Editorial Index */}
          <section id="sb-requirements-index" className="scroll-mt-24 lg:col-span-7 relative overflow-hidden rounded-3xl border border-[#14241E]/12 bg-[#FAF9F3] p-6 sm:p-7 space-y-4 shadow-[0_18px_45px_-28px_rgba(17,33,28,0.22)]">
            {/* Soft matching terracotta & sage wash SVG header */}
            <svg aria-hidden="true" viewBox="0 0 600 96" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full opacity-55">
              <defs>
                <linearGradient id="cardTerraWash" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#EAD6CB" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#ECECE2" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#FAF9F3" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect width="600" height="96" fill="url(#cardTerraWash)" />
              <path d="M-10,64 C160,18 320,86 610,30" fill="none" stroke="#B84A27" strokeWidth="1" opacity="0.25" />
              <path d="M-10,78 C220,38 400,90 610,50" fill="none" stroke="#2F5D52" strokeWidth="0.9" opacity="0.22" />
            </svg>

            <div className="relative flex flex-wrap items-end justify-between gap-3 border-b border-[#14241E]/12 pb-4">
              <div>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#B84A27]">
                  § 02 · Structured Output
                </div>
                <h2 className="mt-1 font-serif text-[32px] leading-none text-[#14241E]">
                  Quote-Backed Requirements
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `All (${requirements.length})` },
                  { id: 'CONFIRMED', label: `Confirmed (${confirmedList.length})` },
                  { id: 'UNCLEAR', label: `Unclear (${unclearList.length})` },
                  { id: 'MISSING/TBC', label: `Missing (${missingList.length})` },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setFilter(p.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      filter === p.id
                        ? 'bg-[#14241E] text-[#F6F5EE]'
                        : 'border border-[#14241E]/12 bg-[#F6F5EE] text-[#4C5C54] hover:text-[#14241E]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean hairline-divided rows (no boxy card-in-card clutter) */}
            <div className="relative divide-y divide-[#14241E]/10 max-h-[560px] overflow-y-auto pr-1">
              <AnimatePresence mode="popLayout">
                {visibleReqs.map((req) => {
                  const isConf = req.status === 'CONFIRMED'
                  const isUnc = req.status === 'UNCLEAR'
                  return (
                    <motion.article
                      key={req.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      onMouseEnter={() => setHoveredReqId(req.id)}
                      onMouseLeave={() => setHoveredReqId(null)}
                      className={`py-4 first:pt-2 last:pb-2 px-2 -mx-2 rounded-xl space-y-2 transition ${
                        hoveredReqId === req.id ? 'bg-[#EFEFE5]/75' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {isConf ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2F5D52]">
                              <CheckCircle2 className="w-3 h-3" /> Confirmed
                            </span>
                          ) : isUnc ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                              <HelpCircle className="w-3 h-3" /> Unclear
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B84A27]">
                              <AlertOctagon className="w-3 h-3" /> Missing / TBC
                            </span>
                          )}
                          <span className="font-mono text-[10px] text-[#7D8C83]">
                            · {req.id} v{req.version}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {!isConf && (
                            <ExpiryClockBadge
                              expiresAt={req.expires_at}
                              expiryHours={req.expiry_hours}
                              onUpdateHours={(hrs) =>
                                onUpdateReq(req.id, { expiry_hours: hrs, reason: `Clock set to ${hrs}h` })
                              }
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReqId(editingReqId === req.id ? null : req.id)
                              setEditDraft({ title: req.title, description: req.description, status: req.status })
                            }}
                            className="p-1 text-[#7D8C83] hover:text-[#14241E]"
                            title="Edit requirement inline"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectRipple(req.id)}
                            className="p-1 text-[#7D8C83] hover:text-[#2F5D52]"
                            title="Inspect ripple impact"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReq(req.id)}
                            className="p-1 text-[#7D8C83] hover:text-[#B84A27]"
                            title="Remove requirement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {editingReqId === req.id ? (
                        <div className="space-y-2 rounded-xl border border-[#14241E]/15 bg-white p-3">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              value={editDraft.title}
                              onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                              className="flex-1 rounded-lg border border-[#14241E]/15 px-3 py-1.5 text-[12.5px] outline-none focus:border-[#2F5D52]"
                            />
                            <select
                              value={editDraft.status}
                              onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value })}
                              className="rounded-lg border border-[#14241E]/15 px-2.5 py-1.5 text-[12px] outline-none"
                            >
                              <option value="CONFIRMED">Confirmed</option>
                              <option value="UNCLEAR">Unclear</option>
                              <option value="MISSING/TBC">Missing / TBC</option>
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            value={editDraft.description}
                            onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                            className="w-full rounded-lg border border-[#14241E]/15 px-3 py-1.5 text-[12px] outline-none focus:border-[#2F5D52]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReqId(null)}
                              className="px-3 py-1 text-[11px] text-[#55655C] hover:text-[#14241E]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateReq(req.id, { ...editDraft, reason: 'Inline edit from Workspace' })
                                setEditingReqId(null)
                              }}
                              className="rounded-full bg-[#2F5D52] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#14241E] transition"
                            >
                              Save v{req.version + 1}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <h3 className="font-serif text-[23px] leading-snug text-[#14241E]">
                          {req.title}
                        </h3>
                      )}

                      {req.quote ? (
                        <p className="font-serif italic text-[16px] leading-relaxed text-[#2F5D52] border-l-2 border-[#2F5D52]/35 pl-3">
                          &ldquo;{req.quote}&rdquo;
                          <span className="ml-2 not-italic font-mono text-[9.5px] uppercase tracking-wider text-[#2F5D52]/80">
                            ✓ verbatim
                          </span>
                        </p>
                      ) : (
                        <p className="text-[12.5px] text-[#4C5C54] leading-relaxed">{req.description}</p>
                      )}

                      {isUnc && req.intent_options?.length > 0 && (
                        <div className="space-y-1.5 pt-1.5">
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#B45309]">
                            Choose a plain-English option to confirm:
                          </div>
                          {req.intent_options.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSelectOption(req.id, opt.id)}
                              className="w-full text-left flex items-center justify-between gap-2 rounded-full border border-[#14241E]/12 bg-[#F6F5EE] px-3.5 py-2 text-[12px] text-[#14241E] transition hover:border-[#2F5D52] hover:bg-[#DCECE4]/60"
                            >
                              <span>{opt.label}</span>
                              <span className="font-mono text-[10px] font-semibold text-[#2F5D52] shrink-0">
                                Confirm →
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {req.status === 'MISSING/TBC' && req.client_questions?.length > 0 && (
                        <ol className="list-decimal list-inside space-y-1 pt-1 text-[12px] text-[#3D4E45] leading-relaxed">
                          {req.client_questions.map((q, qi) => (
                            <li key={qi}>{q}</li>
                          ))}
                        </ol>
                      )}
                    </motion.article>
                  )
                })}
              </AnimatePresence>
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-[#14241E]/12 pt-4 text-[12px]">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="inline-flex items-center gap-1.5 font-medium text-[#14241E] hover:text-[#B84A27] transition"
                >
                  {copiedQuestions ? <Check className="w-3.5 h-3.5 text-[#2F5D52]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedQuestions ? 'Copied Questions' : 'Copy Questions'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  disabled={!brief}
                  className="inline-flex items-center gap-1.5 font-medium text-[#14241E] hover:text-[#2F5D52] transition disabled:opacity-40"
                >
                  {copiedBrief ? <Check className="w-3.5 h-3.5 text-[#2F5D52]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedBrief ? 'Copied Brief!' : 'Copy Brief (MD)'}
                </button>
              </div>
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={!brief}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14241E] px-4 py-2 text-[11.5px] font-semibold text-[#F6F5EE] hover:bg-[#2F5D52] transition"
              >
                <FileDown className="w-3.5 h-3.5" /> Export PDF Spec
              </button>
            </div>
          </section>
        </div>

        {/* Complete Work Breakdown Blueprint */}
        <ProjectBlueprintSection blueprint={brief?.blueprint} />

        {/* 3 Calm Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {[
            { id: 'dna', icon: Dna, title: 'Version History', sub: `${dnaEntries.length} tracked revisions (v1 → v2)` },
            { id: 'ripple', icon: GitBranch, title: 'Dependency Impact', sub: `${brief?.graph?.edges?.length || 0} connected requirements` },
            { id: 'audit', icon: History, title: 'Audit Log & PDF', sub: `${auditEntries.length} logged decisions ready to export` },
          ].map((card) => {
            const Icon = card.icon
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigateTab(card.id)}
                className="rounded-2xl border border-[#14241E]/12 bg-[#F6F5EE] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#B84A27]/40 group flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECECE2] text-[#2F5D52]">
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <div className="font-serif text-[21px] leading-tight text-[#14241E]">{card.title}</div>
                    <div className="text-[12px] text-[#55655C]">{card.sub}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#7D8C83] group-hover:text-[#B84A27] transition shrink-0" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
