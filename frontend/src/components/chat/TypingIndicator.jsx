import { motion, useReducedMotion } from 'motion/react'

function TypingIndicator() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      className="flex items-center gap-3 px-1 py-2"
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      role="status"
    >
      <span className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-[#15161e] px-3 py-2.5" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <motion.span
            className="size-1.5 rounded-full bg-violet-300/80"
            key={dot}
            animate={shouldReduceMotion ? { opacity: 0.65 } : { y: [0, -3, 0], opacity: [0.45, 1, 0.45] }}
            transition={shouldReduceMotion ? undefined : { duration: 0.7, repeat: Infinity, delay: dot * 0.12 }}
          />
        ))}
      </span>
      <span className="text-[10px] text-zinc-500">
        Demo animation · no AI response is being generated
      </span>
    </motion.div>
  )
}

export default TypingIndicator
