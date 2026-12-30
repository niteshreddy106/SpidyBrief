import { useEffect, useState } from 'react'
import { Clock, AlertTriangle } from 'lucide-react'

function formatRemaining(expiresAt, fallbackHours = 48) {
  if (!expiresAt) return { label: `${fallbackHours}h left`, urgency: 'normal' }
  const diffMs = new Date(expiresAt).getTime() - Date.now()
  if (diffMs <= 0) return { label: 'Expired', urgency: 'critical' }
  const totalMinutes = Math.floor(diffMs / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const urgency = hours < 6 ? 'critical' : hours < 18 ? 'warning' : 'normal'
  return {
    label: hours >= 1 ? `${hours}h ${minutes}m` : `${minutes}m`,
    urgency,
  }
}

export function ExpiryClockBadge({ expiresAt, expiryHours, onUpdateHours }) {
  const [state, setState] = useState(() => formatRemaining(expiresAt, expiryHours || 48))
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(expiryHours || 48))

  useEffect(() => {
    setState(formatRemaining(expiresAt, expiryHours || 48))
    const timer = setInterval(() => {
      setState(formatRemaining(expiresAt, expiryHours || 48))
    }, 30000)
    return () => clearInterval(timer)
  }, [expiresAt, expiryHours])

  const palette =
    state.urgency === 'critical'
      ? 'border-[#B84A27]/40 bg-[#B84A27]/10 text-[#9A3412]'
      : state.urgency === 'warning'
        ? 'border-[#B45309]/35 bg-[#FEF3C7] text-[#92400E]'
        : 'border-[#14241E]/15 bg-[#EFEFE5] text-[#3E4F47]'

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const parsed = Math.max(1, Math.min(720, parseInt(draft, 10) || 48))
          onUpdateHours?.(parsed)
          setEditing(false)
        }}
        className="inline-flex items-center gap-1 rounded-full border border-[#2F5D52] bg-white px-2.5 py-0.5 text-[11px]"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="number"
          min="1"
          max="720"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-10 bg-transparent text-[#14241E] outline-none font-mono text-center"
          autoFocus
        />
        <span className="text-[#55655C]">h</span>
        <button type="submit" className="ml-0.5 text-[#2F5D52] font-semibold">
          Set
        </button>
      </form>
    )
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        if (onUpdateHours) {
          setDraft(String(expiryHours || 48))
          setEditing(true)
        }
      }}
      title="Assumption Expiry Clock — click to edit review timer (hours)"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-mono transition hover:opacity-85 ${palette}`}
    >
      {state.urgency === 'critical' ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
      <span>{state.label}</span>
    </button>
  )
}
