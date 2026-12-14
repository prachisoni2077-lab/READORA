import { FileText, PanelLeft, PanelRight, PanelRightClose } from 'lucide-react'

function ChatHeader({
  conversation,
  documentPanelOpen,
  onOpenDocumentDrawer,
  onToggleDocumentPanel,
  onToggleSidebar,
}) {
  const pdf = conversation?.pdf
  const processingLabel =
    pdf?.source === 'sample'
      ? 'Sample preview'
      : pdf?.processingStatus === 'processed'
        ? 'Processed'
        : pdf?.processingStatus === 'processing'
          ? 'Processing'
          : pdf?.processingStatus === 'failed'
            ? 'Processing failed'
            : 'Not ready'

  return (
    <header className="dashboard-chat-header relative z-[2] flex h-[68px] shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          aria-label="Open conversations"
          className="grid size-9 shrink-0 place-items-center rounded-xl text-zinc-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400 md:hidden"
          onClick={onToggleSidebar}
          type="button"
        >
          <PanelLeft size={17} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-medium text-zinc-100 sm:text-[15px]">
            {conversation?.title ?? 'New chat'}
          </h1>
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[10px] text-zinc-500">
            {pdf ? (
              <>
                <FileText className="shrink-0 text-fuchsia-200/75" size={11} aria-hidden="true" />
                <span className="truncate">{pdf.fileName}</span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-wide ${
                    pdf.source === 'sample'
                      ? 'border-amber-200/15 bg-amber-300/[0.07] text-amber-100/85'
                      : pdf.processingStatus === 'processed'
                        ? 'border-cyan-200/15 bg-cyan-300/[0.05] text-cyan-100/85'
                        : 'border-amber-200/15 bg-amber-300/[0.07] text-amber-100/85'
                  }`}
                >
                  <span className={`size-1 rounded-full ${pdf.processingStatus === 'processed' ? 'bg-cyan-200/80' : 'bg-amber-300/80'}`} />
                  {processingLabel}
                </span>
              </>
            ) : (
              <span className="truncate">No document attached</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          aria-expanded={documentPanelOpen}
          aria-label={documentPanelOpen ? 'Collapse document information' : 'Open document information'}
          className="dashboard-panel-toggle hidden h-9 items-center gap-2 rounded-xl border border-violet-100/10 px-3 text-[11px] text-slate-300/75 transition hover:border-cyan-100/20 hover:bg-indigo-200/[0.06] hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-violet-300 xl:inline-flex"
          onClick={onToggleDocumentPanel}
          type="button"
        >
          {documentPanelOpen ? <PanelRightClose size={15} aria-hidden="true" /> : <PanelRight size={15} aria-hidden="true" />}
          Document
        </button>
        <button
          aria-label="Open document information"
          className="dashboard-panel-toggle grid size-9 place-items-center rounded-xl text-slate-300/75 transition hover:bg-indigo-200/[0.08] hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-violet-300 xl:hidden"
          onClick={onOpenDocumentDrawer}
          type="button"
        >
          <PanelRight size={17} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}

export default ChatHeader
