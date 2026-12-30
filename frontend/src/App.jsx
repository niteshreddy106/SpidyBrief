import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from './components/Navbar'
import { WorkspaceView } from './components/WorkspaceView'
import { RequirementsBoardView } from './components/RequirementsBoardView'
import { RequirementDNAView } from './components/RequirementDNAView'
import { RippleGraphView } from './components/RippleGraphView'
import { AuditLogView } from './components/AuditLogView'
import { ExportSpecView } from './components/ExportSpecView'
import { EditorialPageBackdrop } from './components/EditorialPageBackdrop'
import { api } from './api'

const TAB_ORDER = ['workspace', 'board', 'dna', 'ripple', 'audit', 'export']

export default function App() {
  const [activeTab, setActiveTab] = useState('workspace')
  const [direction, setDirection] = useState(1)
  const [engineStatus, setEngineStatus] = useState('connecting')
  const [storageMode, setStorageMode] = useState('local_fallback')
  const [samples, setSamples] = useState([])
  const [rawText, setRawText] = useState('')
  const [briefTitle, setBriefTitle] = useState('E-Commerce Storefront MVP')
  const [clientName, setClientName] = useState('Arjun Mehta · RetailCo')
  const [brief, setBrief] = useState(null)
  const [dnaEntries, setDnaEntries] = useState([])
  const [auditEntries, setAuditEntries] = useState([])
  const [rippleFocusId, setRippleFocusId] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [toast, setToast] = useState(null)

  const notify = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() })
    setTimeout(() => {
      setToast((curr) => (curr && curr.message === message ? null : curr))
    }, 3200)
  }, [])

  const refreshMetadata = useCallback(async (briefId, auditQuery = '') => {
    if (!briefId) return
    const [dnaRes, auditRes] = await Promise.all([
      api.getDNA(briefId),
      api.getAudit(briefId, auditQuery),
    ])
    setDnaEntries(dnaRes.entries || [])
    setAuditEntries(auditRes.entries || [])
  }, [])

  const handleAnalyze = useCallback(
    async (overrideText, overrideTitle, overrideClient) => {
      const textToParse = (overrideText ?? rawText).trim()
      if (textToParse.length < 5) {
        notify('Please paste a client message before analyzing.', 'warning')
        return
      }
      setAnalyzing(true)
      try {
        const result = await api.analyze({
          raw_text: textToParse,
          title: overrideTitle || briefTitle || 'Parsed Project Brief',
          client_name: overrideClient || clientName || 'Client Lead',
          default_expiry_hours: 48,
        })
        setBrief(result)
        setRawText(result.raw_text)
        setRippleFocusId(result.requirements?.[0]?.id || null)
        await refreshMetadata(result.id)
        notify(
          `Parsed ${result.requirements.length} requirements — zero silent assumptions.`,
          'success',
        )
      } catch (err) {
        notify(err.message || 'Analysis failed', 'alert')
      } finally {
        setAnalyzing(false)
      }
    },
    [rawText, briefTitle, clientName, refreshMetadata, notify],
  )

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [health, sampleRes] = await Promise.all([api.health(), api.getSamples()])
        if (!mounted) return
        setEngineStatus(health.status === 'running' ? 'running' : 'offline')
        setStorageMode(health.storage_mode || 'local_fallback')
        const loadedSamples = sampleRes.samples || []
        setSamples(loadedSamples)

        if (loadedSamples.length > 0) {
          const first = loadedSamples[0]
          setRawText(first.raw_text)
          setBriefTitle(first.title)
          setClientName(first.client_name)
          // Automatically run initial live demo parse so judges immediately see the full magic!
          const analyzed = await api.analyze({
            raw_text: first.raw_text,
            title: first.title,
            client_name: first.client_name,
            default_expiry_hours: 48,
          })
          if (!mounted) return
          setBrief(analyzed)
          setRippleFocusId(analyzed.requirements?.[0]?.id || null)
          await refreshMetadata(analyzed.id)
        }
      } catch {
        if (mounted) {
          setEngineStatus('offline')
          notify('Backend not reachable on port 8000. Start FastAPI server.', 'alert')
        }
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  const handleTabChange = (nextTab) => {
    const prevIdx = TAB_ORDER.indexOf(activeTab)
    const nextIdx = TAB_ORDER.indexOf(nextTab)
    setDirection(nextIdx >= prevIdx ? 1 : -1)
    setActiveTab(nextTab)
    if (brief?.id) refreshMetadata(brief.id)
  }

  const handleLoadSample = (sample) => {
    setRawText(sample.raw_text)
    setBriefTitle(sample.title)
    setClientName(sample.client_name)
    handleAnalyze(sample.raw_text, sample.title, sample.client_name)
  }

  const handleSelectOption = async (reqId, optionId) => {
    if (!brief) return
    try {
      const updated = await api.selectOption(brief.id, reqId, optionId, 'Developer')
      setBrief(updated)
      await refreshMetadata(updated.id)
      notify(`${reqId} resolved via Intent Explorer → CONFIRMED (DNA bumped).`, 'success')
    } catch (err) {
      notify(err.message, 'alert')
    }
  }

  const handleUpdateReq = async (reqId, payload) => {
    if (!brief) return
    try {
      const updated = await api.updateRequirement(brief.id, reqId, {
        ...payload,
        actor: 'Developer',
      })
      setBrief(updated)
      await refreshMetadata(updated.id)
      notify(`${reqId} updated & logged to Requirement DNA.`, 'success')
    } catch (err) {
      notify(err.message, 'alert')
    }
  }

  const handleCreateReq = async (payload) => {
    if (!brief) return
    try {
      const updated = await api.createRequirement(brief.id, {
        ...payload,
        actor: 'Developer',
      })
      setBrief(updated)
      await refreshMetadata(updated.id)
      notify(`Added custom requirement & rebuilt NetworkX graph.`, 'success')
    } catch (err) {
      notify(err.message, 'alert')
    }
  }

  const handleDeleteReq = async (reqId) => {
    if (!brief) return
    try {
      const updated = await api.deleteRequirement(brief.id, reqId)
      setBrief(updated)
      await refreshMetadata(updated.id)
      notify(`Deleted ${reqId} and updated Audit Log.`, 'warning')
    } catch (err) {
      notify(err.message, 'alert')
    }
  }

  const handleInspectRipple = (reqId) => {
    setRippleFocusId(reqId)
    handleTabChange('ripple')
  }

  const handleAddAuditNote = async (payload) => {
    if (!brief) return
    try {
      await api.addAuditNote(brief.id, payload)
      await refreshMetadata(brief.id)
      notify('Decision recorded in append-only Audit Log.', 'success')
    } catch (err) {
      notify(err.message, 'alert')
    }
  }

  const handleDownloadPdf = () => {
    if (!brief) return
    const url = api.exportPdfUrl(brief.id)
    window.open(url, '_blank', 'noopener,noreferrer')
    notify('Generating print-ready ReportLab PDF specification…', 'info')
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#E5E7DC] text-[#14241E]">
      {activeTab !== 'workspace' && <EditorialPageBackdrop />}
      <div className="relative z-10 flex flex-col min-h-screen">
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        engineStatus={engineStatus}
        hasBrief={Boolean(brief)}
        onPrimaryAction={() => (brief ? handleDownloadPdf() : handleAnalyze())}
      />

      <main className="flex-1 mx-auto w-full max-w-[1520px] px-4 py-6 lg:px-6">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeTab}
            custom={direction}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'workspace' && (
              <WorkspaceView
                brief={brief}
                rawText={rawText}
                onRawTextChange={setRawText}
                samples={samples}
                onLoadSample={handleLoadSample}
                onAnalyze={() => handleAnalyze()}
                analyzing={analyzing}
                onSelectOption={handleSelectOption}
                onUpdateReq={handleUpdateReq}
                onCreateReq={handleCreateReq}
                onDeleteReq={handleDeleteReq}
                onInspectRipple={handleInspectRipple}
                onDownloadPdf={handleDownloadPdf}
                onNavigateTab={handleTabChange}
                dnaEntries={dnaEntries}
                auditEntries={auditEntries}
              />
            )}

            {activeTab === 'board' && (
              <RequirementsBoardView
                brief={brief}
                onSelectOption={handleSelectOption}
                onUpdateReq={handleUpdateReq}
                onCreateReq={handleCreateReq}
                onDeleteReq={handleDeleteReq}
                onAddAuditNote={handleAddAuditNote}
                onInspectRipple={handleInspectRipple}
                onOpenDNA={() => handleTabChange('dna')}
                dnaEntries={dnaEntries}
              />
            )}

            {activeTab === 'dna' && (
              <RequirementDNAView brief={brief} dnaEntries={dnaEntries} />
            )}

            {activeTab === 'ripple' && (
              <RippleGraphView
                brief={brief}
                initialSelectedId={rippleFocusId}
                onSimulated={() => brief && refreshMetadata(brief.id)}
                onOpenAudit={() => handleTabChange('audit')}
              />
            )}

            {activeTab === 'audit' && (
              <AuditLogView
                brief={brief}
                auditEntries={auditEntries}
                onSearch={(q) => brief && refreshMetadata(brief.id, q)}
                onAddNote={handleAddAuditNote}
                onDownloadPdf={handleDownloadPdf}
              />
            )}

            {activeTab === 'export' && (
              <ExportSpecView
                brief={brief}
                dnaCount={dnaEntries.length}
                auditCount={auditEntries.length}
                onDownloadPdf={handleDownloadPdf}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-[#14241E]/12 bg-[#DDDCD1]/70 px-4 py-4 text-[11px] text-[#4C5C54]">
        <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[#14241E]">SpidyBrief</strong> — &ldquo;Catch the Gaps. Connect the Requirements.&rdquo; · Code of Duty Hackathon
          </span>
          <span className="font-mono">
            Storage: <span className="text-[#2F5D52] font-semibold">{storageMode === 'mongodb' ? 'MongoDB' : 'Local Fallback (JSON)'}</span> · Team WebWeavers (P. Nitesh Reddy &amp; K. Lakshmi Pranitha)
          </span>
        </div>
      </footer>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className={`fixed bottom-5 right-5 z-50 rounded-full border px-5 py-2.5 text-[12.5px] font-medium shadow-xl backdrop-blur-md ${
              toast.tone === 'success'
                ? 'border-[#2F5D52]/30 bg-[#14241E] text-[#E5F2EC]'
                : toast.tone === 'warning'
                  ? 'border-[#B45309]/40 bg-[#78350F] text-[#FEF3C7]'
                  : toast.tone === 'alert'
                    ? 'border-[#B84A27]/40 bg-[#7F1D1D] text-[#FEE2E2]'
                    : 'border-[#14241E]/20 bg-[#14241E] text-[#F6F5EE]'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  )
}
