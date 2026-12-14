import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Check, Copy, FileText, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'

const MarkdownContent = lazy(() => import('./MarkdownContent.jsx'))

function formatMessageTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function MessageBubble({ message }) {
  const [copyLabel, setCopyLabel] = useState('Copy response')
  const copyTimerRef = useRef(null)
  const isUser = message.role === 'user'

  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    },
    [],
  )

  function showCopyFeedback(label) {
    setCopyLabel(label)
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopyLabel('Copy response'), 1600)
  }

  async function copyResponse() {
    if (!navigator.clipboard?.writeText) {
      showCopyFeedback('Copy unavailable')
      return
    }

    try {
      await navigator.clipboard.writeText(message.content)
      showCopyFeedback('Copied')
    } catch {
      showCopyFeedback('Copy failed')
    }
  }

  return (
    <motion.article
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
      initial={{ opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <div className={`flex max-w-[min(90%,680px)] gap-3 sm:max-w-[82%] ${isUser ? 'flex-row-reverse' : ''}`}>
        <span
          className={`dashboard-message-avatar mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${
            isUser
              ? 'border border-violet-100/10 bg-indigo-300/[0.08] text-violet-100/80'
              : 'text-white'
          }`}
          aria-hidden="true"
        >
          {isUser ? <span className="text-[10px] font-semibold">You</span> : <Sparkles size={15} />}
        </span>
        <div className={`min-w-0 ${isUser ? 'text-right' : ''}`}>
          <div className={`mb-1.5 flex items-center gap-2 ${isUser ? 'justify-end' : ''}`}>
            <span className="text-[10px] font-medium text-slate-300/80">{isUser ? 'You' : 'Readora'}</span>
            <time className="text-[9px] text-slate-400/50" dateTime={message.createdAt}>
              {formatMessageTime(message.createdAt)}
            </time>
          </div>
          <div
            className={`text-left text-[13px] leading-6 ${
              isUser
                ? 'dashboard-user-bubble rounded-2xl rounded-tr-md px-4 py-3 text-violet-50'
                : 'py-1 text-slate-200/90'
            }`}
          >
            {!isUser && message.isDemo && (
              <span className="mb-2 inline-flex rounded-full border border-amber-200/[0.15] bg-amber-200/[0.06] px-2.5 py-1 text-[9px] font-medium text-amber-100/90 backdrop-blur-md">
                Sample response · demo only
              </span>
            )}
            {isUser ? (
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            ) : (
              <Suspense fallback={<p className="whitespace-pre-wrap break-words">{message.content}</p>}>
                <MarkdownContent content={message.content} />
              </Suspense>
            )}
            {!isUser && message.sources?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
                {message.sources.map((source) => (
                  <span
                    className="dashboard-citation inline-flex items-center gap-1.5 rounded-lg border border-violet-200/[0.14] bg-indigo-300/[0.07] px-2.5 py-1.5 text-[9px] text-violet-100/90 backdrop-blur-md"
                    key={source.sourceId ?? `${source.label}-${source.page}`}
                  >
                    <FileText size={11} aria-hidden="true" />
                    {source.label} · Page {source.page}{message.isDemo ? ' · sample' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
          {!isUser && (
            <button
              aria-label={copyLabel}
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[9px] text-slate-400/60 transition hover:bg-cyan-100/[0.06] hover:text-cyan-100/80 focus-visible:outline-2 focus-visible:outline-violet-300"
              onClick={copyResponse}
              type="button"
            >
              {copyLabel === 'Copied' ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
              {copyLabel}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default MessageBubble
