import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Brand from './Brand.jsx'

const MotionLink = motion.create(Link)

const links = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
]

function Navbar() {
  return (
    <motion.header
      className="relative z-20 mx-auto w-full max-w-7xl px-5 pt-5 sm:px-8 lg:px-10"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center justify-between gap-4">
        <Brand />

        <nav className="hidden items-center gap-8 text-[13px] text-zinc-400 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <a key={link.href} className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            className="inline-flex rounded-full px-3 py-2 text-[13px] text-zinc-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400"
            to="/login"
          >
            Sign in
          </Link>
          <MotionLink
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white px-4 py-2.5 text-[12px] font-semibold text-zinc-950 shadow-[0_4px_22px_rgba(255,255,255,0.09)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400 sm:px-5 sm:text-[13px]"
            to="/signup"
            whileHover={{ y: -2, boxShadow: '0 8px 26px rgba(255,255,255,0.16)' }}
            whileTap={{ scale: 0.97 }}
          >
            Get started
            <ArrowUpRight size={14} aria-hidden="true" />
          </MotionLink>
        </div>
      </div>
      <nav className="mt-4 flex items-center justify-center gap-7 border-t border-white/[0.07] pt-3 text-[12px] text-zinc-400 md:hidden" aria-label="Mobile navigation">
        {links.map((link) => (
          <a key={link.href} className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
    </motion.header>
  )
}

export default Navbar
