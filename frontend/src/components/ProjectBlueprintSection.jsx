import { useState } from 'react'
import { motion } from 'framer-motion'
import { Layers, Clock, Check, Cpu, Milestone } from 'lucide-react'

const STACK_HINTS = {
  Frontend: 'Screens, forms & mobile-friendly UI',
  Backend: 'APIs, rules & data validation',
  Database: 'Stores users, records & orders',
  Payments: 'Cards, UPI, invoices & refunds',
  Hosting: 'Live site, SSL & fast CDN delivery',
  Video: 'In-browser audio & video calls',
  Auth: 'Logins, roles & access security',
  Compliance: 'Encryption, logs & privacy safety',
}

export function ProjectBlueprintSection({ blueprint }) {
  const [checked, setChecked] = useState({})
  if (!blueprint || !blueprint.core_modules?.length) return null

  const totalTasks = blueprint.core_modules.reduce((acc, m) => acc + (m.tasks?.length || 0), 0)
  const doneTasks = Object.values(checked).filter(Boolean).length

  const toggle = (key) => setChecked((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mt-10 rounded-3xl border border-[#14241E]/12 bg-[#F6F5EE] p-6 sm:p-8 shadow-[0_20px_50px_-30px_rgba(17,33,28,0.2)] space-y-7"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#14241E]/12 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B84A27]">
            Complete Work Breakdown · Proposed (Not Yet Confirmed)
          </div>
          <h2 className="font-serif text-[34px] sm:text-[42px] leading-[1.05] text-[#14241E]">
            {blueprint.project_type}
          </h2>
          <p className="text-[14px] leading-relaxed text-[#4C5C54]">
            {blueprint.executive_summary}
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#14241E]/12 bg-[#ECECE2] px-4 py-3 shrink-0">
          <Clock className="w-4 h-4 text-[#2F5D52]" />
          <div className="leading-tight">
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#55655C]">
              Estimated Timeline
            </div>
            <div className="text-[13px] font-semibold text-[#14241E]">
              {blueprint.estimated_timeline}
            </div>
          </div>
        </div>
      </div>

      {/* Core Modules */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#3E4F47]">
            <Layers className="w-3.5 h-3.5 text-[#2F5D52]" />
            Full Scope Modules &amp; Tasks ({blueprint.core_modules.length})
          </div>
          <div className="font-mono text-[10.5px] text-[#2F5D52] font-semibold">
            {doneTasks} / {totalTasks} tasks selected
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {blueprint.core_modules.map((mod, idx) => (
            <motion.div
              key={mod.name}
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="rounded-2xl border border-[#14241E]/10 bg-white/80 p-5 space-y-2.5 transition hover:border-[#2F5D52]/40 hover:shadow-[0_14px_28px_-20px_rgba(17,33,28,0.28)]"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-[21px] leading-snug text-[#14241E]">{mod.name}</h3>
                <span className="font-mono text-[10px] text-[#7D8C83]">0{idx + 1}</span>
              </div>
              <p className="text-[12.5px] leading-relaxed text-[#55655C]">{mod.description}</p>
              <ul className="space-y-1.5 pt-1 border-t border-[#14241E]/8">
                {mod.tasks.map((task) => {
                  const key = `${mod.name}::${task}`
                  const isDone = Boolean(checked[key])
                  return (
                    <li key={task}>
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        className="w-full text-left flex items-start gap-2 text-[12px] text-[#1F332B] hover:text-[#2F5D52] transition group"
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            isDone
                              ? 'border-[#2F5D52] bg-[#2F5D52] text-white'
                              : 'border-[#14241E]/25 bg-white group-hover:border-[#2F5D52]'
                          }`}
                        >
                          {isDone && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className={isDone ? 'line-through text-[#7D8C83]' : ''}>{task}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Delivery Phases & Suggested Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#3E4F47]">
            <Milestone className="w-3.5 h-3.5 text-[#B84A27]" />
            Delivery Phases &amp; Milestones
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {blueprint.phases?.map((p) => (
              <div key={p.phase} className="rounded-2xl border border-[#14241E]/10 bg-white/75 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#14241E]">{p.phase}</span>
                  <span className="rounded-full bg-[#ECECE2] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#B84A27] shrink-0">
                    {p.duration}
                  </span>
                </div>
                <p className="text-[12px] text-[#55655C] leading-relaxed">
                  {p.deliverables.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#3E4F47]">
            <Cpu className="w-3.5 h-3.5 text-[#2F5D52]" />
            Suggested Tech Stack
          </div>
          <div className="rounded-2xl border border-[#14241E]/12 bg-white/85 divide-y divide-[#14241E]/8 overflow-hidden">
            {Object.entries(blueprint.recommended_stack || {}).map(([layer, val]) => (
              <div key={layer} className="px-4 py-3 space-y-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#B84A27]">
                    {layer}
                  </span>
                  {STACK_HINTS[layer] && (
                    <span className="text-[10.5px] italic font-serif text-[#64746C]">
                      {STACK_HINTS[layer]}
                    </span>
                  )}
                </div>
                <div className="text-[13.5px] font-semibold text-[#14241E] leading-snug">
                  {val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  )
}
