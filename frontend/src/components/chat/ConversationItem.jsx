import { useEffect, useRef, useState } from 'react'
import { Check, FileText, MessageSquareText, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { formatFileSize, formatRelativeTime } from '../../utils/chatHelpers.js'

function ConversationItem({
  collapsed,
  conversation,
  isActive,
  onDelete,
  onExpand,
  onRename,
  onSelect,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [isSavingRename, setIsSavingRename] = useState(false)
  const [draftTitle, setDraftTitle] = useState(conversation.title)
  const renameInputRef = useRef(null)
  const { pdf } = conversation
  const pdfName = pdf?.fileName ?? 'No PDF attached'
  const lastActivityAt = conversation.lastActivityAt ?? conversation.createdAt

  useEffect(() => {
    if (isRenaming) renameInputRef.current?.focus()
  }, [isRenaming])

  async function saveTitle(event) {
    event.preventDefault()
    if (isSavingRename) return

    const title = draftTitle.trim()
    if (!title) {
      setDraftTitle(conversation.title)
      setIsRenaming(false)
      return
    }

    setIsSavingRename(true)
    try {
      const saved = await onRename(conversation.id, title)
      if (saved) {
        setIsRenaming(false)
        setMenuOpen(false)
      }
    } finally {
      setIsSavingRename(false)
    }
  }

  function cancelRename() {
    setDraftTitle(conversation.title)
    setIsRenaming(false)
  }

  return (
    <motion.div
      layout
      className={`relative ${menuOpen ? 'z-30' : ''}`}
      whileHover={{ y: -1 }}
    >
      {isRenaming ? (
        <form className="flex items-center gap-1 rounded-xl border border-violet-300/25 bg-white/[0.05] p-1" onSubmit={saveTitle}>
          <input
            ref={renameInputRef}
            aria-label={`Rename ${conversation.title}`}
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-zinc-100 outline-none"
            maxLength={70}
            onChange={(event) => setDraftTitle(event.target.value)}
            disabled={isSavingRename}
            onKeyDown={(event) => {
              if (event.key === 'Escape') cancelRename()
            }}
            value={draftTitle}
          />
          <button
            aria-label="Save conversation name"
            className="grid size-7 place-items-center rounded-lg text-emerald-300 hover:bg-emerald-300/10 focus-visible:outline-2 focus-visible:outline-emerald-300"
            disabled={isSavingRename}
            type="submit"
          >
            <Check size={14} aria-hidden="true" />
          </button>
          <button
            aria-label="Cancel renaming"
            className="grid size-7 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-violet-300"
            disabled={isSavingRename}
            onClick={cancelRename}
            type="button"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </form>
      ) : (
        <div
          className={`group/item flex items-center gap-1 rounded-xl border transition-colors ${
            isActive
              ? 'dashboard-conversation-active border-cyan-200/20 bg-gradient-to-br from-violet-400/[0.15] via-indigo-400/[0.1] to-cyan-300/[0.08] text-slate-50'
              : 'dashboard-conversation-idle border-transparent text-slate-400 hover:border-indigo-200/[0.12] hover:bg-indigo-300/[0.055] hover:text-slate-100'
          }`}
        >
          <button
            aria-current={isActive ? 'page' : undefined}
            aria-label={`${conversation.title}, ${pdfName}`}
            className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-3 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-400 ${
              collapsed ? 'justify-center px-1.5' : 'px-2.5'
            }`}
            onClick={() => onSelect(conversation.id)}
            title={collapsed ? `${conversation.title} · ${pdfName}` : undefined}
            type="button"
          >
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg border ${
              isActive
                ? 'border-violet-200/15 bg-violet-300/[0.12] text-cyan-100'
                : 'border-white/[0.04] bg-indigo-200/[0.04] text-violet-200/80'
            }`}>
              <MessageSquareText size={15} aria-hidden="true" />
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium leading-4">{conversation.title}</span>
                <span className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[10px] text-slate-400/80">
                  <FileText className="shrink-0 text-fuchsia-200/70" size={11} aria-hidden="true" />
                  <span className="truncate">{pdfName}</span>
                </span>
                <span className="mt-2 flex min-w-0 items-center justify-between gap-2 text-[9px] text-slate-500">
                  <span className="truncate">{pdf ? formatFileSize(pdf.fileSize) : 'No document'}</span>
                  <time className="shrink-0" dateTime={lastActivityAt}>
                    {formatRelativeTime(lastActivityAt)}
                  </time>
                </span>
              </span>
            )}
          </button>
          {!collapsed && (
            <button
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Conversation options for ${conversation.title}`}
              className="mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 opacity-0 transition hover:bg-white/10 hover:text-zinc-200 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-violet-400 group-hover/item:opacity-100"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              <MoreHorizontal size={16} aria-hidden="true" />
            </button>
          )}
          {collapsed && (
            <button
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Conversation options for ${conversation.title}`}
              className="absolute right-0 top-2 grid size-7 place-items-center rounded-lg bg-[#15161d] text-zinc-500 opacity-0 transition hover:text-zinc-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-violet-400 group-hover/item:opacity-100"
              onClick={() => {
                if (collapsed) onExpand()
                setMenuOpen((open) => !open)
              }}
              type="button"
            >
              <MoreHorizontal size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <AnimatePresence>
        {menuOpen && !isRenaming && (
          <motion.div
            className="dashboard-glass dashboard-context-menu absolute right-1 top-10 z-30 w-40 rounded-xl p-1.5"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            role="menu"
          >
            <button
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-300 hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-violet-400"
              onClick={() => {
                setDraftTitle(conversation.title)
                setMenuOpen(false)
                if (collapsed) onExpand()
                setIsRenaming(true)
              }}
              role="menuitem"
              type="button"
            >
              <Pencil size={13} aria-hidden="true" />
              Rename
            </button>
            <button
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-300 hover:bg-rose-300/10 focus-visible:outline-2 focus-visible:outline-rose-300"
              onClick={() => {
                setMenuOpen(false)
                onDelete(conversation)
              }}
              role="menuitem"
              type="button"
            >
              <Trash2 size={13} aria-hidden="true" />
              Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default ConversationItem
