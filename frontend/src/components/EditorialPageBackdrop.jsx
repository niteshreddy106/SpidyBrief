/**
 * Reusable atmospheric editorial watercolor backdrop for inner tabs
 * (BOARD, DEPENDENCIES, HISTORY, AUDIT & PDF, EXPORT PDF) so every section
 * shares the same rich parchment, sage-teal, and terracotta craft as WORKSPACE.
 */
export function EditorialPageBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMin slice"
        className="h-full w-full opacity-95"
      >
        <defs>
          <radialGradient id="epSageBloom" cx="18%" cy="18%" r="42%">
            <stop offset="0%" stopColor="#B8C9BC" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#E5E7DC" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="epTerraBloom" cx="84%" cy="12%" r="36%">
            <stop offset="0%" stopColor="#D99B7F" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#E5E7DC" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="epDeepSageBottom" cx="50%" cy="100%" r="52%">
            <stop offset="0%" stopColor="#466D60" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#C4D0C5" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#E5E7DC" stopOpacity="0" />
          </radialGradient>
          <filter id="epGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.04" />
            </feComponentTransfer>
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#epSageBloom)" />
        <rect width="1440" height="900" fill="url(#epTerraBloom)" />
        <rect width="1440" height="900" fill="url(#epDeepSageBottom)" />

        {/* Subtle flowing organic editorial contours */}
        <path
          d="M-60,210 C280,140 520,280 860,180 C1120,104 1320,164 1500,120"
          fill="none"
          stroke="#2F5D52"
          strokeWidth="1.2"
          opacity="0.14"
        />
        <path
          d="M-60,255 C310,185 560,320 900,220 C1160,145 1340,200 1500,160"
          fill="none"
          stroke="#B84A27"
          strokeWidth="1"
          opacity="0.12"
        />
        <path
          d="M-60,720 C360,640 760,820 1160,680 C1320,624 1420,660 1500,640"
          fill="none"
          stroke="#2F5D52"
          strokeWidth="1.4"
          opacity="0.12"
        />
        <path
          d="M-60,765 C390,695 810,855 1210,720 C1360,670 1440,700 1500,685"
          fill="none"
          stroke="#B84A27"
          strokeWidth="0.9"
          opacity="0.1"
        />

        {/* Delicate anchor dots along contours */}
        <circle cx="860" cy="180" r="3" fill="#2F5D52" opacity="0.22" />
        <circle cx="1160" cy="680" r="3.5" fill="#B84A27" opacity="0.2" />
        <circle cx="310" cy="216" r="2.5" fill="#B84A27" opacity="0.18" />

        {/* Subtle matte vintage paper grain */}
        <rect width="1440" height="900" filter="url(#epGrain)" />
      </svg>
    </div>
  )
}
