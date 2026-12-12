import { ArrowUpRight, BookOpenCheck, Search } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import AuthArtwork from './AuthArtwork.jsx'
import Brand from './Brand.jsx'

const MotionLink = motion.create(Link)

function AuthLayout({ children, pageName }) {
  const reduceMotion = useReducedMotion()

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#090a0f] text-zinc-100">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_36%,rgba(107,73,205,0.16),transparent_40%),radial-gradient(ellipse_at_88%_76%,rgba(45,99,208,0.12),transparent_40%)]"
        aria-hidden="true"
      />
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Brand />
        <MotionLink
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400 sm:text-sm"
          to="/"
          whileHover={{ x: 2 }}
        >
          Back to Readora
          <ArrowUpRight size={14} aria-hidden="true" />
        </MotionLink>
      </header>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 pb-10 pt-5 sm:px-8 sm:pb-14 md:grid-cols-[0.88fr_1.12fr] md:gap-8 lg:gap-14 lg:px-10">
        <motion.section
          className="hidden min-w-0 max-w-lg md:block"
          initial={reduceMotion ? false : { opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          aria-label="About Readora"
        >
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3.5 py-2 text-[11px] font-medium tracking-wide text-violet-200">
            <span className="size-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_2px_rgba(167,139,250,0.65)]" />
            A clearer way to read
          </span>
          <h1 className="max-w-[540px] text-4xl font-medium leading-[1.08] tracking-[-0.07em] text-white lg:text-5xl xl:text-6xl">
            Make every page make sense.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-zinc-400">
            Chat with your PDFs, find the details that matter, and move from reading to understanding.
          </p>
          <AuthArtwork />
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-2">
              <BookOpenCheck className="text-violet-300" size={14} aria-hidden="true" />
              Answers grounded in your PDFs
            </span>
            <span className="inline-flex items-center gap-2">
              <Search className="text-blue-300" size={14} aria-hidden="true" />
              Find what matters, faster
            </span>
          </div>
        </motion.section>

        <motion.section
          className="glass-panel mx-auto w-full min-w-0 max-w-[480px] rounded-[26px] p-5 shadow-[0_26px_90px_rgba(0,0,0,0.38)] sm:p-8 lg:p-9"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          aria-label={`${pageName} form`}
        >
          {children}
        </motion.section>
      </div>
      <footer className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-5 text-center text-[11px] text-zinc-600 sm:px-8 lg:px-10">
        Authentication will be connected in a later development phase.
      </footer>
    </main>
  )
}

export default AuthLayout
