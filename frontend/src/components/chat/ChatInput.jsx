import { useEffect, useRef } from 'react'
import { ArrowUp, Paperclip } from 'lucide-react'
import { motion } from 'motion/react'

function ChatInput({ canAsk = false, hasPdf, isSending = false, onAttach, onChange, onSend, value }) {
  const textareaRef = useRef(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    if (!value) {
      textarea.style.height = '44px'
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
  }, [value])

  function handleSubmit(event) {
    event.preventDefault()
    if (value.trim() && canAsk && !isSending) onSend()
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (value.trim() && canAsk && !isSending) onSend()
    }
  }

  return (
    <div className="dashboard-composer-dock relative z-[2] shrink-0 px-3 pb-3 pt-2 sm:px-6 sm:pb-5">
      <form
        className="dashboard-composer mx-auto max-w-3xl rounded-[22px] border p-3 transition sm:p-4"
        onSubmit={handleSubmit}
      >
        <textarea
          ref={textareaRef}
          aria-label="Message"
          className="block min-h-12 max-h-40 w-full resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-[13px] leading-6 text-slate-100 outline-none placeholder:text-slate-400/60 sm:px-4"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={4000}
          placeholder={
            canAsk
              ? 'Ask something about this document…'
              : hasPdf
                ? 'This PDF is not ready for questions yet…'
                : 'Attach a PDF to start a conversation…'
          }
          rows={1}
          value={value}
        />
        <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
          <div className="flex min-w-0 items-center gap-1">
            <button
              aria-label="Attach a PDF"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-300/70 transition hover:bg-cyan-100/[0.07] hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-violet-300"
              onClick={onAttach}
              type="button"
            >
              <Paperclip size={16} aria-hidden="true" />
            </button>
            <span className="hidden truncate text-[10px] text-slate-400/60 sm:inline">
              {isSending
                ? 'Generating answer…'
                : canAsk
                  ? 'Enter to send · Shift + Enter for a new line'
                  : hasPdf
                    ? 'PDF processing must complete before sending'
                    : 'Select a PDF before sending'}
            </span>
          </div>
          <motion.button
            aria-label="Send message"
            className="dashboard-send-button grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-500 text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 disabled:cursor-not-allowed disabled:from-slate-700 disabled:via-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:shadow-none"
            disabled={!value.trim() || !canAsk || isSending}
            type="submit"
            whileHover={value.trim() && canAsk && !isSending ? { y: -1 } : undefined}
            whileTap={value.trim() && canAsk && !isSending ? { scale: 0.94 } : undefined}
          >
            <ArrowUp size={16} aria-hidden="true" />
          </motion.button>
        </div>
      </form>
      <p className="mx-auto mt-2 max-w-3xl text-center text-[9px] leading-4 text-slate-400/50">
        Questions and answers are saved to this chat with source pages.
      </p>
    </div>
  )
}

export default ChatInput
