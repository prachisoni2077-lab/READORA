import { motion } from 'motion/react'
import { BookOpenCheck, Clock3, Search, Sparkles } from 'lucide-react'

const features = [
  {
    icon: BookOpenCheck,
    title: 'Chat with your PDFs',
    description: 'Turn long, dense documents into a natural conversation. Ask freely and follow the thread that matters to you.',
    accent: 'from-violet-400/15 to-violet-400/[0.02]',
    iconColor: 'text-violet-200',
  },
  {
    icon: Sparkles,
    title: 'Answers in moments',
    description: 'Get clear, useful responses without digging through page after page to find a single detail.',
    accent: 'from-blue-400/15 to-blue-400/[0.02]',
    iconColor: 'text-blue-200',
  },
  {
    icon: Search,
    title: 'Find the exact detail',
    description: 'Move from broad questions to specific passages with answers connected to the content you shared.',
    accent: 'from-fuchsia-400/15 to-fuchsia-400/[0.02]',
    iconColor: 'text-fuchsia-200',
  },
  {
    icon: Clock3,
    title: 'Pick up where you left off',
    description: 'Keep your document conversations together so important context is easy to return to.',
    accent: 'from-indigo-400/15 to-indigo-400/[0.02]',
    iconColor: 'text-indigo-200',
  },
]

function FeatureSection() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-28 lg:px-10">
      <motion.div
        className="mx-auto mb-12 max-w-2xl text-center sm:mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.55 }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">Built for clarity</p>
        <h2 className="mt-4 text-3xl font-medium tracking-[-0.055em] text-white sm:text-5xl">
          Less searching.
          <span className="text-zinc-500"> More understanding.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
          The tools you need to get from a stack of pages to the insight you came for.
        </p>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature, index) => {
          const Icon = feature.icon

          return (
            <motion.article
              key={feature.title}
              className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br ${feature.accent} p-6 transition-colors hover:border-white/[0.16] sm:p-7`}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              whileHover={{ y: -5 }}
            >
              <span className={`mb-7 grid size-11 place-items-center rounded-xl border border-white/[0.08] bg-black/20 ${feature.iconColor}`}>
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-zinc-100">{feature.title}</h3>
              <p className="mt-3 text-[13px] leading-6 text-zinc-400">{feature.description}</p>
              <span className="pointer-events-none absolute -bottom-16 -right-12 size-36 rounded-full bg-white/[0.025] blur-2xl transition-colors group-hover:bg-white/[0.06]" />
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}

export default FeatureSection
