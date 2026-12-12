import { BookOpenText } from 'lucide-react'
import { Link } from 'react-router-dom'

function Brand({ compact = false }) {
  return (
    <Link
      className="inline-flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400"
      to="/"
      aria-label="Readora home"
    >
      <span className="grid size-9 place-items-center rounded-xl border border-violet-300/20 bg-gradient-to-br from-violet-500/25 to-blue-500/15 text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <BookOpenText size={19} strokeWidth={1.8} aria-hidden="true" />
      </span>
      {!compact && <span className="text-[17px] font-semibold tracking-[-0.04em] text-white">readora</span>}
    </Link>
  )
}

export default Brand
