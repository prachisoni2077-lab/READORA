import { FileText, MessageCircle, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

function AuthArtwork() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative mt-8 h-[230px] w-full max-w-[430px] sm:h-[285px]" aria-hidden="true">
      <motion.div
        className="absolute left-[22%] top-[2%] size-52 rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(161,125,255,0.68),rgba(99,70,200,0.32)_40%,rgba(46,94,199,0.08)_72%,transparent)] blur-2xl sm:size-64"
        animate={reduceMotion ? undefined : { scale: [0.96, 1.04, 0.96], opacity: [0.68, 0.9, 0.68] }}
        transition={{ duration: 9, ease: 'easeInOut', repeat: Infinity }}
      />
      <motion.div
        className="absolute left-[19%] top-[6%] size-[190px] rounded-full border border-violet-200/[0.12] sm:size-[230px]"
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 44, ease: 'linear', repeat: Infinity }}
      />
      <div className="absolute left-[4%] top-[12%] w-[68%] max-w-[285px] rounded-2xl border border-white/[0.12] bg-[#171823]/90 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.38)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-rose-400/10 text-rose-200">
            <FileText size={17} />
          </span>
          <div>
            <p className="text-[11px] font-medium text-zinc-100">Research overview</p>
            <p className="mt-1 text-[9px] text-zinc-500">PDF document · 18 pages</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <span className="block h-1 rounded-full bg-white/10" />
          <span className="block h-1 w-[86%] rounded-full bg-white/[0.07]" />
          <span className="block h-1 w-[62%] rounded-full bg-white/[0.07]" />
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[9px] text-zinc-400">
          <Sparkles className="text-violet-300" size={12} />
          Ready for your questions
        </div>
      </div>

      <motion.div
        className="absolute bottom-[5%] right-[2%] w-[58%] max-w-[240px] rounded-2xl border border-white/[0.12] bg-[#1a1b27]/95 p-3.5 shadow-[0_20px_65px_rgba(0,0,0,0.4)] backdrop-blur-xl"
        animate={reduceMotion ? undefined : { y: [0, -7, 0], rotate: [1, 0, 1] }}
        transition={{ duration: 7, ease: 'easeInOut', repeat: Infinity, delay: 0.4 }}
      >
        <div className="flex items-center gap-2 text-[9px] text-zinc-400">
          <MessageCircle className="text-blue-300" size={12} />
          A conversation with your PDF
        </div>
        <p className="mt-2 text-[10px] leading-5 text-zinc-200">
          “What are the key points I should know?”
        </p>
        <div className="mt-2 rounded-lg border border-violet-300/10 bg-violet-300/[0.06] px-2.5 py-2 text-[9px] leading-4 text-violet-100/90">
          A clear answer, grounded in your document.
        </div>
      </motion.div>
    </div>
  )
}

export default AuthArtwork
