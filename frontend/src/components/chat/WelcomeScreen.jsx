import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import PDFUpload from './PDFUpload.jsx'

const suggestedQuestions = [
  'Summarize the key ideas',
  'What should I pay attention to?',
  'Explain a section in simple terms',
]

function WelcomeScreen({ onFileSelected, onSelectQuestion }) {
  return (
    <motion.div
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-8 text-center sm:px-8 sm:py-12"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
    >
      <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-100/75">
        <Sparkles size={12} aria-hidden="true" />
        A fresh conversation
      </p>
      <h1 className="mt-3 text-2xl font-medium tracking-[-0.055em] text-white sm:text-3xl">
        What would you like to explore?
      </h1>
      <p className="mt-2 text-sm text-zinc-400">Your documents hold the answers. Let’s find them.</p>

      <div className="mt-8 w-full max-w-lg text-left">
        <PDFUpload onFileSelected={onFileSelected} />
      </div>

      <p className="mt-5 max-w-lg text-[10px] leading-5 text-zinc-600">
        PDFs are uploaded and saved to this chat. Text extraction and AI responses are not connected yet.
      </p>

      <div className="mt-8 w-full max-w-lg">
        <p className="mb-3 text-left text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-600">
          Try a question
        </p>
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          {suggestedQuestions.map((question) => (
            <button
              key={question}
              className="rounded-full border border-white/[0.08] bg-white/[0.025] px-3.5 py-2 text-[10px] text-zinc-400 transition hover:border-violet-300/25 hover:bg-violet-300/[0.06] hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
              onClick={() => onSelectQuestion(question)}
              type="button"
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-8 text-[11px] leading-5 text-zinc-600">
        Readora helps you find the useful details hiding in your documents.
      </p>
    </motion.div>
  )
}

export default WelcomeScreen
