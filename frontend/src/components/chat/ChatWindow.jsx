import { useEffect, useRef } from 'react'
import { BookOpenText, FileText, Info } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import ChatHeader from './ChatHeader.jsx'
import ChatInput from './ChatInput.jsx'
import MessageBubble from './MessageBubble.jsx'
import WelcomeScreen from './WelcomeScreen.jsx'

function ChatWindow({
  conversation,
  documentPanelOpen,
  draft,
  isLoading = false,
  isSending = false,
  onChangeDraft,
  onFileSelected,
  onOpenDocumentDrawer,
  onOpenMobileSidebar,
  onOpenUpload,
  onSendMessage,
  onSelectQuestion,
  onToggleDocumentPanel,
}) {
  const messageListRef = useRef(null)
  const messages = conversation?.messages ?? []
  const hasPdf = Boolean(conversation?.pdf)
  const canAsk = Boolean(
    conversation?.documents.some(
      (document) =>
        document.source === 'backend' && document.processingStatus === 'processed',
    ),
  )
  const documentStatusMessage =
    conversation?.pdf?.source === 'sample'
      ? 'This sample conversation is for preview only.'
      : conversation?.pdf?.processingStatus === 'processed'
        ? 'Ask a question to get an answer with sources from this PDF.'
        : conversation?.pdf?.processingStatus === 'failed'
          ? canAsk
            ? 'This PDF could not be processed, but questions can use other processed PDFs in this chat.'
            : 'This PDF could not be processed. Replace it with another PDF before asking questions.'
          : 'This PDF is not ready for questions yet.'
  const showWelcome = !isLoading && !hasPdf && messages.length === 0

  useEffect(() => {
    const messageList = messageListRef.current
    if (messageList) {
      messageList.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' })
    }
  }, [conversation?.id, messages.length])

  return (
    <section className="dashboard-chat flex min-h-0 min-w-0 flex-1 flex-col">
      <ChatHeader
        conversation={conversation}
        documentPanelOpen={documentPanelOpen}
        onOpenDocumentDrawer={onOpenDocumentDrawer}
        onToggleDocumentPanel={onToggleDocumentPanel}
        onToggleSidebar={onOpenMobileSidebar}
      />

      <div className="dashboard-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain" ref={messageListRef}>
        {isLoading ? (
          <div className="flex min-h-full items-center justify-center text-xs text-zinc-400" role="status">
            Loading conversation…
          </div>
        ) : showWelcome ? (
          <div className="flex min-h-full items-center justify-center">
            <WelcomeScreen
              onFileSelected={onFileSelected}
              onSelectQuestion={onSelectQuestion}
            />
          </div>
        ) : (
          <div className="relative z-[1] mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-10">
            {!hasPdf && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300/10 bg-amber-300/[0.04] px-3.5 py-3 text-[10px] leading-5 text-amber-100/80">
                <Info className="mt-0.5 shrink-0 text-amber-200" size={14} aria-hidden="true" />
                <span>This conversation has no PDF attached. Its saved messages are shown, but sending is disabled until a PDF is selected.</span>
              </div>
            )}
            {hasPdf && messages.length === 0 && (
              <motion.div
                className="flex flex-1 flex-col items-center justify-center py-10 text-center"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <span className="grid size-12 place-items-center rounded-2xl border border-violet-200/10 bg-violet-400/[0.07] text-violet-200">
                  <BookOpenText size={21} aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-base font-medium text-zinc-200">Your document is attached</h2>
                <p className="mt-2 max-w-sm text-xs leading-5 text-zinc-500">
                  <span className="inline-flex max-w-full items-center gap-1.5 align-middle">
                    <FileText className="shrink-0 text-rose-300/80" size={12} aria-hidden="true" />
                    <span className="truncate">{conversation.pdf.fileName}</span>
                  </span>
                  <span className="mt-1 block">{documentStatusMessage}</span>
                </p>
              </motion.div>
            )}
            <div className="space-y-6">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      <ChatInput
        canAsk={canAsk}
        hasPdf={hasPdf}
        onAttach={onOpenUpload}
        onChange={onChangeDraft}
        onSend={onSendMessage}
        isSending={isSending}
        value={draft}
      />
    </section>
  )
}

export default ChatWindow
