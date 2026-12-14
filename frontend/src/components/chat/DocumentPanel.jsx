import { FileText, Info, PanelRightClose, Upload, X } from 'lucide-react'
import { formatFileSize } from '../../utils/chatHelpers.js'

function formatSelectedAt(value) {
  if (!value) return 'Unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unavailable'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function DocumentPanel({ isMobile = false, onClose, onRemove, onUpload, pdf }) {
  return (
    <div className="dashboard-document-panel flex h-full min-h-0 flex-col border-l border-violet-200/[0.1] bg-[#0b0d20]/85 backdrop-blur-2xl">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-violet-200/[0.09] px-4">
        <div>
          <h2 className="text-xs font-semibold text-zinc-200">Document information</h2>
          <p className="mt-1 text-[10px] text-zinc-600">This conversation only</p>
        </div>
        <button
          aria-label={isMobile ? 'Close document panel' : 'Collapse document information'}
          className="grid size-9 place-items-center rounded-xl text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-violet-400"
          onClick={onClose}
          type="button"
        >
          {isMobile ? <X size={16} aria-hidden="true" /> : <PanelRightClose size={16} aria-hidden="true" />}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {pdf ? (
          <>
            <div className="dashboard-document-card rounded-2xl border border-violet-200/[0.11] bg-indigo-300/[0.045] p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-fuchsia-200/10 bg-fuchsia-300/[0.08] text-fuchsia-100/85">
                  <FileText size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="break-words text-xs font-medium leading-5 text-zinc-100">{pdf.fileName}</p>
                  <p className="mt-1 text-[10px] text-zinc-500">
                    {pdf.source === 'backend'
                      ? 'Saved to this conversation'
                      : pdf.source === 'sample'
                        ? 'Sample PDF · demo data'
                        : 'Selected locally'}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-violet-100/[0.1] bg-indigo-200/[0.04] px-2 text-[10px] font-medium text-slate-200/85 transition hover:border-cyan-100/20 hover:bg-cyan-200/[0.07] focus-visible:outline-2 focus-visible:outline-violet-300"
                  onClick={onUpload}
                  type="button"
                >
                  <Upload size={12} aria-hidden="true" />
                  Replace
                </button>
                <button
                  className="grid size-8 place-items-center rounded-lg border border-violet-100/[0.1] text-slate-400/70 transition hover:border-rose-200/20 hover:bg-rose-300/10 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-rose-300"
                  onClick={onRemove}
                  title="Remove document from this conversation"
                  type="button"
                  aria-label={`Remove ${pdf.fileName}`}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <section className="mt-6">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-600">File details</h3>
              <dl className="mt-3 space-y-3">
                <div className="flex justify-between gap-3 text-[11px]">
                  <dt className="text-zinc-500">File type</dt>
                  <dd className="text-right text-zinc-300">{pdf.mimeType || 'application/pdf'}</dd>
                </div>
                <div className="flex justify-between gap-3 text-[11px]">
                  <dt className="text-zinc-500">File size</dt>
                  <dd className="text-right text-zinc-300">{formatFileSize(pdf.fileSize)}</dd>
                </div>
                <div className="flex justify-between gap-3 text-[11px]">
                  <dt className="text-zinc-500">Page count</dt>
                  <dd className="text-right text-zinc-500">
                    {pdf.pageCount ?? 'Unavailable · demo'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="mt-6">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-600">
                Processing status
              </h3>
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300/10 bg-amber-300/[0.045] p-3">
                <Info className="mt-0.5 shrink-0 text-amber-200" size={14} aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-medium text-amber-100/90">
                    {pdf.source === 'sample'
                      ? 'Sample preview only'
                      : pdf.processingStatus === 'processed'
                        ? 'Processed · ready for questions'
                        : pdf.processingStatus === 'processing'
                          ? 'Processing PDF…'
                          : pdf.processingStatus === 'failed'
                            ? 'Processing failed'
                            : 'Uploaded · not ready'}
                  </p>
                  <p className="mt-1 text-[10px] leading-5 text-zinc-500">
                    {pdf.source === 'sample'
                      ? 'Sample content is for preview only.'
                      : pdf.processingStatus === 'processed'
                        ? 'Ask a question to receive an answer with source pages.'
                        : pdf.processingStatus === 'failed'
                          ? 'Replace this PDF with another file before asking questions.'
                          : 'Questions are available once PDF processing completes.'}
                  </p>
                </div>
              </div>
            </section>

            <section className="mt-6">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-600">
                Upload information
              </h3>
              <p className="mt-3 text-[10px] leading-5 text-zinc-500">
                {pdf.source === 'backend'
                  ? 'Uploaded to this conversation'
                  : pdf.source === 'sample'
                    ? 'Demo document added'
                    : 'Selected in this browser session'} ·{' '}
                {formatSelectedAt(pdf.selectedAt)}
              </p>
              {pdf.source === 'backend' && (
                <p className="mt-2 text-[10px] text-zinc-600">
                  The stored PDF is associated with this chat.
                </p>
              )}
            </section>
          </>
        ) : (
          <div className="flex h-full min-h-[250px] flex-col items-center justify-center text-center">
            <span className="grid size-12 place-items-center rounded-2xl border border-violet-200/[0.1] bg-indigo-200/[0.04] text-violet-100/70">
              <FileText size={19} aria-hidden="true" />
            </span>
            <p className="mt-4 text-xs font-medium text-zinc-300">No document attached</p>
            <p className="mt-2 max-w-[190px] text-[10px] leading-5 text-zinc-600">
              Attach a PDF to associate it with this conversation.
            </p>
            <button
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 px-3 text-[10px] font-medium text-zinc-300 transition hover:border-violet-300/20 hover:bg-violet-300/[0.06] focus-visible:outline-2 focus-visible:outline-violet-400"
              onClick={onUpload}
              type="button"
            >
              <Upload size={13} aria-hidden="true" />
              Attach PDF
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default DocumentPanel
