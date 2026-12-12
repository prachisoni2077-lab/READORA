import { motion } from 'motion/react'
import { FilePlus2, Replace } from 'lucide-react'

function ConfirmReplacePdfDialog({
  currentFileName,
  isUploading = false,
  newFileName,
  onCancel,
  onCreateNew,
  onReplace,
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
      role="presentation"
    >
      <motion.section
        aria-labelledby="replace-pdf-title"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#171821] p-5 shadow-2xl sm:p-6"
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        role="dialog"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-violet-400/10 text-violet-200">
          <Replace size={18} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-white" id="replace-pdf-title">
          Replace this conversation’s PDF?
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          This conversation currently has <span className="text-zinc-200">{currentFileName}</span>.
          You selected <span className="text-zinc-200">{newFileName}</span>.
        </p>
        <p className="mt-2 text-xs leading-5 text-zinc-500">
          Replacing clears this conversation’s messages so they are not tied to the new PDF. Start a new chat to keep the current conversation unchanged.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-violet-400"
            onClick={onCancel}
            disabled={isUploading}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-300/15 bg-violet-400/[0.08] px-4 py-2.5 text-xs font-medium text-violet-100 transition hover:bg-violet-400/[0.14] focus-visible:outline-2 focus-visible:outline-violet-300"
            onClick={onCreateNew}
            disabled={isUploading}
            type="button"
          >
            <FilePlus2 size={14} aria-hidden="true" />
            Create new chat
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-violet-300"
            onClick={onReplace}
            disabled={isUploading}
            type="button"
          >
            <Replace size={14} aria-hidden="true" />
            {isUploading ? 'Saving…' : 'Replace PDF'}
          </button>
        </div>
      </motion.section>
    </motion.div>
  )
}

export default ConfirmReplacePdfDialog
