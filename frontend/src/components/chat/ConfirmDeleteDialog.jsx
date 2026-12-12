import { motion } from 'motion/react'
import { Trash2 } from 'lucide-react'

function ConfirmDeleteDialog({ conversation, isDeleting = false, onCancel, onConfirm }) {
  if (!conversation) return null

  return (
    <motion.div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
      role="presentation"
    >
      <motion.section
        aria-labelledby="delete-dialog-title"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#171821] p-5 shadow-2xl sm:p-6"
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        role="dialog"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-rose-400/10 text-rose-300">
          <Trash2 size={18} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-white" id="delete-dialog-title">
          Delete this conversation?
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          “{conversation.title}” and its saved messages will be permanently deleted.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-violet-400"
            onClick={onCancel}
            disabled={isDeleting}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/90 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-400 focus-visible:outline-2 focus-visible:outline-rose-300"
            onClick={() => onConfirm(conversation.id)}
            disabled={isDeleting}
            type="button"
          >
            <Trash2 size={13} aria-hidden="true" />
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </motion.section>
    </motion.div>
  )
}

export default ConfirmDeleteDialog
