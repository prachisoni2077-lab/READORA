import { ArrowUpRight, MoveUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import Brand from './Brand.jsx'

const MotionLink = motion.create(Link)
const currentYear = new Date().getFullYear()

function Footer() {
  return (
    <>
      <section id="get-started" className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <motion.div
          className="relative overflow-hidden rounded-[28px] border border-violet-200/10 bg-[#11121a] px-6 py-12 text-center sm:px-12 sm:py-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6 }}
        >
          <div className="pointer-events-none absolute -left-20 -top-32 size-72 rounded-full bg-violet-600/15 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-36 -right-16 size-80 rounded-full bg-blue-600/10 blur-[100px]" />
          <p className="relative text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">Make room for the good questions</p>
          <h2 className="relative mx-auto mt-4 max-w-2xl text-3xl font-medium tracking-[-0.06em] text-white sm:text-5xl">
            Your next document deserves a conversation.
          </h2>
          <p className="relative mx-auto mt-4 max-w-lg text-sm leading-7 text-zinc-400">
            Readora is a simpler way to spend less time searching and more time understanding.
          </p>
          <motion.a
            className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
            href="#top"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
          >
            Back to the top
            <ArrowUpRight size={15} aria-hidden="true" />
          </motion.a>
        </motion.div>
      </section>
      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-xs leading-5 text-zinc-500">
              A thoughtful space to explore, understand, and get more from every PDF.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-zinc-400" aria-label="Footer navigation">
            <a className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" href="#features">Features</a>
            <a className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" href="#how-it-works">How it works</a>
            <MotionLink className="inline-flex items-center gap-1 rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" to="/signup">
              Get started <MoveUpRight size={12} aria-hidden="true" />
            </MotionLink>
          </nav>
          <p className="text-[11px] text-zinc-600">© {currentYear} Readora. All rights reserved.</p>
        </div>
      </footer>
    </>
  )
}

export default Footer
