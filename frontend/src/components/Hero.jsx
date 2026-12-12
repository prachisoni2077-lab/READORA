import { motion } from 'motion/react'
import {
  ArrowDown,
  ArrowRight,
  Check,
  FileText,
  MessageCircle,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const MotionLink = motion.create(Link)

function Hero() {
  return (
    <section
      id="top"
      className="relative isolate overflow-hidden"
      aria-labelledby="hero-heading"
    >
      <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] opacity-70" />
      <div className="hero-aura pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto grid min-h-[690px] max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[0.94fr_1.06fr] lg:gap-8 lg:px-10 lg:pb-24 lg:pt-14">
        <motion.div
          className="relative z-10 max-w-[590px]"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3.5 py-2 text-[11px] font-medium tracking-wide text-violet-200 sm:text-xs">
            <span className="size-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_2px_rgba(167,139,250,0.65)]" />
            A clearer way to work with documents
          </div>
          <h1
            id="hero-heading"
            className="max-w-[660px] text-[clamp(2.7rem,7vw,5.25rem)] font-medium leading-[1.02] tracking-[-0.075em] text-white"
          >
            Your PDFs.
            <br />
            Your Answers.
            <br />
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-blue-300 bg-clip-text text-transparent">
              One Conversation.
            </span>
          </h1>
          <p className="mt-7 max-w-[480px] text-[15px] leading-7 text-zinc-400 sm:text-base sm:leading-8">
            Make sense of the fine print, find the details that matter, and ask your documents anything—in plain language.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <MotionLink
              className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_32px_rgba(106,78,226,0.3)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
              to="/signup"
              whileHover={{ y: -2, boxShadow: '0 12px 36px rgba(106,78,226,0.42)' }}
              whileTap={{ scale: 0.97 }}
            >
              Get started
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" size={16} aria-hidden="true" />
            </MotionLink>
            <motion.a
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-3.5 text-sm font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
              href="#features"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
            >
              Explore features
              <ArrowDown size={15} aria-hidden="true" />
            </motion.a>
          </div>
          <div className="mt-9 flex items-center gap-3 text-xs text-zinc-500">
            <div className="flex -space-x-2">
              {['A', 'M', 'J'].map((initial, index) => (
                <span
                  key={initial}
                  className={`grid size-7 place-items-center rounded-full border-2 border-[#0b0c12] text-[9px] font-semibold text-white ${
                    index === 0 ? 'bg-violet-700' : index === 1 ? 'bg-blue-700' : 'bg-fuchsia-800'
                  }`}
                  aria-hidden="true"
                >
                  {initial}
                </span>
              ))}
            </div>
            <span>Made for curious minds and busy days</span>
          </div>
        </motion.div>

        <div className="relative mx-auto flex min-h-[390px] w-full max-w-[570px] items-center justify-center sm:min-h-[490px]">
          <div className="absolute left-1/2 top-1/2 size-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/[0.13] blur-[85px] sm:size-[430px]" />
          <motion.div
            className="absolute left-[8%] top-[13%] z-10 hidden w-[160px] rounded-2xl border border-white/10 bg-[#181923]/90 p-3.5 shadow-2xl backdrop-blur-md sm:block"
            animate={{ y: [0, -8, 0], rotate: [-3, -2, -3] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-rose-400/10 text-rose-300">
                <FileText size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[10px] font-medium text-zinc-200">Research brief</span>
                <span className="mt-0.5 block text-[9px] text-zinc-500">PDF · 12 pages</span>
              </span>
            </div>
            <div className="mt-3 space-y-1.5">
              <span className="block h-1 w-full rounded bg-white/10" />
              <span className="block h-1 w-[76%] rounded bg-white/[0.07]" />
            </div>
          </motion.div>

          <motion.div
            className="absolute bottom-[12%] right-[4%] z-20 hidden max-w-[205px] rounded-2xl border border-white/10 bg-[#191a24]/95 p-3.5 shadow-2xl backdrop-blur-xl sm:block"
            animate={{ y: [0, 8, 0], rotate: [2, 1, 2] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          >
            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
              <MessageCircle size={13} className="text-violet-300" aria-hidden="true" />
              <span>Ask your document</span>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-zinc-200">What are the key findings?</p>
          </motion.div>

          <motion.div
            className="glass-panel soft-glow relative z-10 w-full max-w-[420px] overflow-hidden rounded-[24px] p-4 sm:p-5"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-violet-400/10 text-violet-200">
                  <FileText size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-zinc-200">Climate Report 2024</p>
                  <p className="mt-0.5 text-[9px] text-zinc-500">12 pages · Ready to explore</p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-300/10 bg-emerald-300/[0.07] px-2 py-1 text-[9px] text-emerald-200">
                <Check className="mr-1 inline" size={10} aria-hidden="true" />
                Added
              </span>
            </div>

            <div className="space-y-4 py-5">
              <div className="ml-auto max-w-[84%] rounded-2xl rounded-br-md bg-violet-500/15 px-3.5 py-2.5 text-[11px] leading-[1.65] text-violet-50">
                What are the report’s main takeaways?
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 text-white">
                  <Sparkles size={12} aria-hidden="true" />
                </span>
                <div className="rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.035] px-3.5 py-3 text-[10px] leading-[1.75] text-zinc-300">
                  The report highlights three priorities: accelerating clean energy adoption, strengthening climate resilience, and improving transparency in emissions reporting.
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-violet-300/10 bg-violet-300/[0.06] px-2 py-1 text-[9px] text-violet-200">
                    <span className="size-1 rounded-full bg-violet-300" />
                    Source · Page 4
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/20 px-3.5 py-3 text-[10px] text-zinc-500">
              <span>Ask a follow-up question...</span>
              <span className="grid size-6 place-items-center rounded-lg bg-violet-500/80 text-white">
                <ArrowRight size={12} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-center text-[9px] text-zinc-600">Answers grounded in your document</p>
          </motion.div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="border-t border-white/[0.07]" />
      </div>
    </section>
  )
}

export default Hero
