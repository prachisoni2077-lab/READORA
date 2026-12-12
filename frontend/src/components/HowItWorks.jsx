import { motion } from 'motion/react'
import { ArrowRight, FileUp, MessageSquareText, WandSparkles } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: FileUp,
    title: 'Bring your PDF',
    description: 'Start with the document you need to understand, from a quick brief to a detailed report.',
  },
  {
    number: '02',
    icon: MessageSquareText,
    title: 'Ask your questions',
    description: 'Use your own words. Explore a topic, clarify a paragraph, or find a specific fact.',
  },
  {
    number: '03',
    icon: WandSparkles,
    title: 'Get the big picture',
    description: 'Receive a clear answer connected to your document, ready for the next question.',
  },
]

function HowItWorks() {
  return (
    <section id="how-it-works" className="border-y border-white/[0.06] bg-[#0d0e14]">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-28 lg:px-10">
        <motion.div
          className="mb-14 flex flex-col gap-5 sm:mb-16 sm:flex-row sm:items-end sm:justify-between"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55 }}
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-300">Simple by design</p>
            <h2 className="mt-4 max-w-xl text-3xl font-medium tracking-[-0.055em] text-white sm:text-5xl">
              A good question is all it takes.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-7 text-zinc-400">
            No complicated workflows. Just your documents, a question, and a little more clarity.
          </p>
        </motion.div>

        <div className="grid gap-10 md:grid-cols-3 md:gap-6">
          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <motion.article
                key={step.number}
                className="relative"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                {index < steps.length - 1 && (
                  <span className="absolute left-[58px] top-[28px] hidden h-px w-[calc(100%-32px)] bg-gradient-to-r from-violet-300/25 to-transparent md:block" />
                )}
                <div className="relative z-10 flex items-center gap-4">
                  <span className="grid size-14 place-items-center rounded-2xl border border-violet-200/10 bg-gradient-to-br from-violet-400/10 to-blue-400/[0.04] text-violet-200">
                    <Icon size={21} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.18em] text-zinc-600">{step.number}</span>
                  {index < steps.length - 1 && <ArrowRight className="ml-auto text-zinc-700 md:hidden" size={16} aria-hidden="true" />}
                </div>
                <h3 className="mt-6 text-lg font-medium tracking-[-0.03em] text-white">{step.title}</h3>
                <p className="mt-2 max-w-[310px] text-[13px] leading-6 text-zinc-400">{step.description}</p>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
