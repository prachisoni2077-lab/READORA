function AiOrb({ className = '' }) {
  return (
    <div aria-hidden="true" className={`readora-ai-orb ${className}`}>
      <span className="readora-ai-orb-halo" />
      <svg className="readora-ai-orb-art" viewBox="0 0 180 180" fill="none">
        <defs>
          <radialGradient id="orb-core" cx="0" cy="0" r="1" gradientTransform="translate(90 90) rotate(90) scale(75)">
            <stop stopColor="#a5f3fc" stopOpacity=".22" />
            <stop offset=".48" stopColor="#8b5cf6" stopOpacity=".1" />
            <stop offset="1" stopColor="#0b102b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="orb-line-a" x1="30" y1="50" x2="150" y2="137" gradientUnits="userSpaceOnUse">
            <stop stopColor="#67e8f9" />
            <stop offset=".48" stopColor="#818cf8" />
            <stop offset="1" stopColor="#e879f9" />
          </linearGradient>
          <linearGradient id="orb-line-b" x1="39" y1="132" x2="143" y2="43" gradientUnits="userSpaceOnUse">
            <stop stopColor="#a78bfa" />
            <stop offset=".52" stopColor="#67e8f9" />
            <stop offset="1" stopColor="#f0abfc" />
          </linearGradient>
          <filter id="orb-glow" x="0" y="0" width="180" height="180" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="90" cy="90" r="76" fill="url(#orb-core)" />
        <g className="readora-orb-ring readora-orb-ring-a" filter="url(#orb-glow)">
          <path
            d="M25 92C35 51 59 34 88 34c34 0 58 22 67 58-10 37-34 56-66 56-31 0-54-18-64-56Z"
            stroke="url(#orb-line-a)"
            strokeOpacity=".9"
            strokeWidth="1.25"
          />
          <path
            d="M33 87c14-27 33-41 58-41 26 0 47 15 57 43-12 30-32 46-58 46-25 0-45-16-57-48Z"
            stroke="url(#orb-line-b)"
            strokeOpacity=".6"
            strokeWidth=".8"
          />
        </g>
        <g className="readora-orb-ring readora-orb-ring-b">
          <ellipse cx="90" cy="90" rx="45" ry="70" stroke="#a5f3fc" strokeOpacity=".46" strokeWidth=".8" />
          <ellipse cx="90" cy="90" rx="70" ry="42" stroke="#d8b4fe" strokeOpacity=".44" strokeWidth=".8" />
        </g>
        <g fill="#cffafe">
          <circle cx="43" cy="73" r="1.35" />
          <circle cx="58" cy="39" r="1.1" />
          <circle cx="127" cy="47" r="1.4" />
          <circle cx="146" cy="88" r="1.15" />
          <circle cx="122" cy="137" r="1.3" />
          <circle cx="53" cy="126" r="1.1" />
          <circle cx="89" cy="21" r="1" />
          <circle cx="96" cy="158" r="1.1" />
        </g>
      </svg>
    </div>
  )
}

export default AiOrb
