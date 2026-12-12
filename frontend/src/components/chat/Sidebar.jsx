import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageSquarePlus,
  Search,
  Settings2,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Brand from '../Brand.jsx'
import ConversationItem from './ConversationItem.jsx'

function Sidebar({
  collapsed = false,
  conversations,
  isCreatingChat = false,
  isLoadingConversations = false,
  loadError = '',
  isMobile = false,
  onCloseMobile,
  onNewChat,
  onRetryLoad,
  onRename,
  onRequestDelete,
  onSelectConversation,
  onToggleCollapse,
  search,
  selectedConversationId,
  setSearch,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const filteredConversations = conversations.filter((conversation) => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return `${conversation.title} ${conversation.pdf?.fileName ?? ''}`.toLowerCase().includes(query)
  })

  return (
    <div className="dashboard-sidebar flex h-full min-h-0 flex-col overflow-hidden border-r border-violet-300/[0.1] bg-[#0b0d20]/85 backdrop-blur-2xl">
      <div className={`flex h-[68px] shrink-0 items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Brand compact={collapsed && !isMobile} />
        {isMobile ? (
          <button
            aria-label="Close sidebar"
            className="grid size-9 place-items-center rounded-xl text-zinc-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
            onClick={onCloseMobile}
            type="button"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="grid size-9 place-items-center rounded-xl text-zinc-500 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
            onClick={onToggleCollapse}
            type="button"
          >
            {collapsed ? <ChevronRight size={17} aria-hidden="true" /> : <ChevronLeft size={17} aria-hidden="true" />}
          </button>
        )}
      </div>

      <div className={`shrink-0 ${collapsed ? 'px-2' : 'px-3'}`}>
        <motion.button
          className={`dashboard-new-chat flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-violet-300/25 bg-gradient-to-r from-violet-500/20 via-indigo-500/15 to-cyan-400/10 text-violet-50 transition hover:border-cyan-200/35 hover:from-violet-500/25 hover:to-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
            collapsed ? 'px-0' : 'px-3'
          }`}
          onClick={onNewChat}
          disabled={isLoadingConversations || isCreatingChat}
          title={collapsed ? 'New chat' : undefined}
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
        >
          <MessageSquarePlus size={16} aria-hidden="true" />
          {!collapsed && (
            <span className="text-xs font-medium">
              {isCreatingChat ? 'Creating…' : 'New chat'}
            </span>
          )}
        </motion.button>
      </div>

      <div className={`mt-4 shrink-0 ${collapsed ? 'px-2' : 'px-3'}`}>
        {collapsed ? (
          <button
            aria-label="Expand sidebar to search conversations"
            className="grid h-10 w-full place-items-center rounded-xl text-zinc-500 transition hover:bg-white/[0.05] hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-400"
            onClick={onToggleCollapse}
            type="button"
          >
            <Search size={16} aria-hidden="true" />
          </button>
        ) : (
          <div className="flex h-10 items-center gap-2.5 rounded-xl border border-indigo-100/[0.1] bg-indigo-950/30 px-3 text-slate-400 shadow-inner shadow-indigo-300/[0.025] transition focus-within:border-cyan-200/30 focus-within:bg-indigo-900/30 focus-within:text-cyan-200">
            <Search size={15} aria-hidden="true" />
            <input
              aria-label="Search conversations"
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-500"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search conversations"
              type="search"
              value={search}
            />
            {search && (
              <button
                aria-label="Clear conversation search"
                className="grid size-6 place-items-center rounded-md hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
                onClick={() => setSearch('')}
                type="button"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`mt-5 flex min-h-0 flex-1 flex-col overflow-hidden ${collapsed ? 'px-2' : 'px-3'}`}>
        {!collapsed && (
          <div className="mb-2 flex shrink-0 items-center justify-between px-2">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
              Recent conversations
            </h2>
            <span className="text-[10px] text-zinc-600">{filteredConversations.length}</span>
          </div>
        )}
        <div className="dashboard-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pb-3 pr-1">
          <AnimatePresence initial={false}>
            {filteredConversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                collapsed={collapsed}
                conversation={conversation}
                isActive={selectedConversationId === conversation.id}
                onDelete={onRequestDelete}
                onExpand={onToggleCollapse}
                onRename={onRename}
                onSelect={(id) => {
                  onSelectConversation(id)
                  if (isMobile) onCloseMobile()
                }}
              />
            ))}
          </AnimatePresence>
          {isLoadingConversations && !collapsed && (
            <p className="px-3 py-6 text-center text-[11px] text-zinc-500" role="status">
              Loading saved conversations…
            </p>
          )}
          {loadError && !collapsed && (
            <div className="px-3 py-6 text-center" role="alert">
              <p className="text-[11px] leading-5 text-rose-300">{loadError}</p>
              <button
                className="mt-2 text-[10px] font-medium text-violet-300 hover:text-violet-200"
                onClick={onRetryLoad}
                type="button"
              >
                Retry
              </button>
            </div>
          )}
          {!isLoadingConversations && !loadError && filteredConversations.length === 0 && !collapsed && (
            <div className="px-3 py-6 text-center">
              <FileText className="mx-auto mb-2 text-zinc-700" size={18} aria-hidden="true" />
              <p className="text-[11px] leading-5 text-zinc-500">
                {search ? 'No matching conversations.' : 'No saved conversations yet.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className={`relative mt-auto shrink-0 border-t border-violet-200/[0.09] bg-[#090b1a]/50 py-3 ${collapsed ? 'px-2' : 'px-3'}`}>
        <AnimatePresence>
          {settingsOpen && !collapsed && (
            <motion.div
              className="dashboard-glass absolute bottom-[calc(100%-4px)] left-3 right-3 z-30 rounded-xl p-3"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-200">Workspace settings</p>
                <button
                  aria-label="Close settings"
                  className="grid size-7 place-items-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
                  onClick={() => setSettingsOpen(false)}
                  type="button"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-zinc-500">
                Dark appearance · Demo workspace
              </p>
              <p className="mt-1 text-[10px] text-zinc-600">Account settings are not connected.</p>
            </motion.div>
          )}
        </AnimatePresence>
        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <div
            className={`grid size-9 shrink-0 place-items-center rounded-full border border-violet-300/15 bg-gradient-to-br from-violet-500/25 to-blue-500/20 text-xs font-semibold text-violet-100 ${
              collapsed ? 'mx-auto' : ''
            }`}
            aria-label="Guest workspace"
          >
            G
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-zinc-200">Guest workspace</p>
                <p className="mt-0.5 text-[10px] text-zinc-600">Frontend demo</p>
              </div>
              <button
                aria-expanded={settingsOpen}
                aria-label="Settings"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-400"
                onClick={() => setSettingsOpen((open) => !open)}
                type="button"
              >
                <Settings2 size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {collapsed && (
            <button
              aria-label="Settings"
              className="grid size-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-400"
              onClick={() => {
                setSettingsOpen(true)
                onToggleCollapse()
              }}
              type="button"
            >
              <Settings2 size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Sidebar
