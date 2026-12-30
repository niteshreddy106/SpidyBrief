import { motion } from 'framer-motion'

const TABS = [
  { id: 'workspace', label: 'WORKSPACE' },
  { id: 'board', label: 'BOARD' },
  { id: 'ripple', label: 'DEPENDENCIES' },
  { id: 'dna', label: 'HISTORY' },
  { id: 'audit', label: 'AUDIT & PDF' },
]

export function Navbar({ activeTab, onTabChange, engineStatus, onPrimaryAction, hasBrief }) {
  return (
    <header className="sticky top-0 z-50 border-b border-[#14241E]/10 bg-[#E5E7DC]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1340px] items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
        {/* Left: Minimal editorial wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('workspace')}
          className="flex items-center gap-2.5 text-left shrink-0 group"
        >
          <span className="grid grid-cols-2 gap-[2.5px] p-1">
            <span className="h-[5px] w-[5px] rounded-[1.5px] bg-[#14241E]" />
            <span className="h-[5px] w-[5px] rounded-[1.5px] bg-[#14241E]" />
            <span className="h-[5px] w-[5px] rounded-[1.5px] bg-[#14241E]" />
            <span className="h-[5px] w-[5px] rounded-full bg-[#B84A27]" />
          </span>
          <span className="font-serif text-[23px] leading-none tracking-tight text-[#14241E]">
            spidybrief
          </span>
        </button>

        {/* Right: Calm spaced uppercase links matching Dispatch */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative py-1 text-[10.5px] font-medium tracking-[0.14em] uppercase transition ${
                  active ? 'text-[#14241E]' : 'text-[#55655C] hover:text-[#14241E]'
                }`}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="editorialNavLine"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#B84A27]"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
              </button>
            )
          })}

          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={!hasBrief}
            className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#B84A27] border-b border-[#B84A27]/60 pb-0.5 transition hover:text-[#14241E] hover:border-[#14241E] disabled:opacity-40"
          >
            {engineStatus === 'running' ? 'EXPORT PDF' : 'STARTING…'}
          </button>
        </nav>

        {/* Mobile quick PDF CTA */}
        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={!hasBrief}
          className="md:hidden text-[10.5px] font-semibold tracking-[0.12em] uppercase text-[#B84A27] border-b border-[#B84A27]/60 pb-0.5"
        >
          Export PDF
        </button>
      </div>

      {/* Mobile scrollable links */}
      <nav className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-[#14241E]/8 px-5 py-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`shrink-0 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                active ? 'text-[#B84A27] underline underline-offset-4' : 'text-[#55655C]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
