import { useEffect, useRef, useState } from 'react'
import { FileText, Info, Plus, UploadCloud, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { formatFileSize } from '../../utils/chatHelpers.js'

function PDFUpload({
  isOpen = false,
  modal = false,
  isUploading = false,
  onClose,
  onFileSelected,
  onRemove,
  pdf,
}) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!modal || !isOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, modal, onClose])

  function chooseFile(file) {
    if (!file || isUploading) return

    const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf')
    const hasCompatibleType = !file.type || file.type === 'application/pdf'
    if (!hasPdfExtension || !hasCompatibleType) {
      setError('Choose a PDF file to attach to this conversation.')
      return
    }
    if (file.size === 0) {
      setError('Choose a non-empty PDF file.')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('The PDF must be 20 MB or smaller.')
      return
    }

    setError('')
    onFileSelected(file)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    chooseFile(event.dataTransfer.files[0])
  }

  function fileDetails() {
    if (!pdf) return null

    return (
      <div className="dashboard-document-card rounded-2xl border border-violet-200/[0.11] bg-indigo-300/[0.045] p-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-400/10 text-rose-200">
            <FileText size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-100">{pdf.fileName}</p>
            <p className="mt-1 text-[11px] text-zinc-500">
              PDF · {formatFileSize(pdf.fileSize)} · {
                pdf.source === 'backend'
                  ? 'Saved to this chat'
                  : pdf.source === 'sample'
                    ? 'Sample file'
                    : 'Selected locally'
              }
            </p>
          </div>
          {onRemove && (
            <button
              aria-label={`Remove ${pdf.fileName}`}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-rose-300"
              onClick={onRemove}
              type="button"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {pdf.source === 'local' && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-[10px]">
              <span className="text-zinc-400">Local file selection</span>
              <span className="text-emerald-300">Complete</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                className="h-full origin-left rounded-full bg-gradient-to-r from-violet-400 to-blue-400"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              />
            </div>
            <p className="mt-2 text-[10px] text-zinc-600">
              This file is selected locally and has not been uploaded.
            </p>
          </div>
        )}
      </div>
    )
  }

  function dropZone() {
    return (
      <>
        <motion.div
          className={`dashboard-dropzone rounded-2xl border border-dashed p-5 text-center transition-colors sm:p-6 ${
            isDragging
              ? 'border-violet-300/70 bg-violet-300/[0.08]'
              : 'border-violet-200/[0.18] bg-indigo-300/[0.025] hover:border-cyan-100/30 hover:bg-violet-300/[0.045]'
          }`}
          onDragEnter={(event) => {
            event.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false)
          }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          whileHover={{ y: -2 }}
        >
          <span className="mx-auto grid size-11 place-items-center rounded-2xl border border-violet-200/10 bg-gradient-to-br from-violet-400/15 to-blue-400/10 text-violet-200">
            <UploadCloud size={20} aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-zinc-200">Drop a PDF here</p>
          <p className="mt-1 text-[10px] text-zinc-500">or choose one from your device</p>
          <button
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-[11px] font-medium text-zinc-200 transition hover:border-violet-200/25 hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            <Plus size={14} aria-hidden="true" />
            {isUploading ? 'Uploading…' : 'Browse PDFs'}
          </button>
          <p className="mt-3 text-[9px] text-zinc-600">PDF files only · maximum 20 MB</p>
        </motion.div>
        {error && (
          <p className="mt-2 flex items-center gap-2 text-xs text-rose-300" role="alert">
            <Info size={14} aria-hidden="true" />
            {error}
          </p>
        )}
      </>
    )
  }

  if (modal) {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 z-[70] grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) onClose()
            }}
          >
            <motion.section
              aria-labelledby="pdf-upload-title"
              aria-modal="true"
              className="dashboard-glass w-full max-w-md rounded-3xl p-5 sm:p-7"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              role="dialog"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-violet-300">Document</p>
                  <h2 className="mt-2 text-lg font-semibold text-white" id="pdf-upload-title">
                    Attach a PDF
                  </h2>
                </div>
                <button
                  aria-label="Close PDF upload"
                  className="grid size-9 place-items-center rounded-xl text-zinc-400 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
                  onClick={onClose}
                  type="button"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>
              {pdf && <div className="mb-3">{fileDetails()}</div>}
              {dropZone()}
              <input
                ref={inputRef}
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(event) => {
                  chooseFile(event.target.files?.[0])
                  event.target.value = ''
                }}
                type="file"
                disabled={isUploading}
              />
              <p className="mt-4 text-center text-[10px] leading-5 text-zinc-600">
                PDFs are saved to this conversation. Text extraction and AI responses are not connected yet.
              </p>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    )
  }

  return (
    <div className="w-full">
      {pdf ? fileDetails() : dropZone()}
      <input
        ref={inputRef}
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => {
          chooseFile(event.target.files?.[0])
          event.target.value = ''
        }}
        type="file"
        disabled={isUploading}
      />
      {pdf && (
        <button
          className="mt-3 text-[11px] font-medium text-violet-300 transition hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          Choose a different PDF
        </button>
      )}
    </div>
  )
}

export default PDFUpload
