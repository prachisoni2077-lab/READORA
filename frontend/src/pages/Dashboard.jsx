import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { toast, Toaster } from 'react-hot-toast'
import ChatWindow from '../components/chat/ChatWindow.jsx'
import ConfirmDeleteDialog from '../components/chat/ConfirmDeleteDialog.jsx'
import DashboardAtmosphere from '../components/chat/DashboardAtmosphere.jsx'
import DocumentPanel from '../components/chat/DocumentPanel.jsx'
import PDFUpload from '../components/chat/PDFUpload.jsx'
import Sidebar from '../components/chat/Sidebar.jsx'
import {
  askQuestion,
  createChat,
  deleteDocument,
  deleteChat,
  deleteMessage,
  getChat,
  getChats,
  getDocuments,
  getMessages,
  uploadDocument,
  updateChat,
} from '../services/chatApi.js'
import { getApiErrorMessage } from '../config/api.js'

const ConfirmReplacePdfDialog = lazy(() => import('../components/chat/ConfirmReplacePdfDialog.jsx'))

function mapApiChat(chat) {
  return {
    id: chat.id,
    title: chat.title,
    pdf: null,
    documents: [],
    messages: [],
    createdAt: chat.created_at,
    lastActivityAt: chat.updated_at,
  }
}

function mapApiSource(source) {
  return {
    sourceId: source.source_id,
    documentId: source.document_id,
    label: source.filename,
    page: source.page_number,
  }
}

function mapApiMessage(message, sources = []) {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    createdAt: message.created_at,
    sources,
  }
}

function mapApiDocument(document) {
  return {
    id: document.document_id,
    documentId: document.document_id,
    chatId: document.chat_id,
    fileName: document.original_filename,
    fileSize: document.file_size,
    mimeType: 'application/pdf',
    pageCount: null,
    processingStatus: document.processing_status,
    source: 'backend',
    selectedAt: document.created_at,
  }
}

function hydrateConversation(chat, messages, documents) {
  const mappedDocuments = documents.map(mapApiDocument)
  return {
    ...mapApiChat(chat),
    pdf: mappedDocuments[0] ?? null,
    documents: mappedDocuments,
    messages: messages.map(mapApiMessage),
  }
}

function sortByLastActivity(conversations) {
  return [...conversations].sort(
    (first, second) =>
      new Date(second.lastActivityAt).getTime() - new Date(first.lastActivityAt).getTime(),
  )
}

function Dashboard() {
  const [conversations, setConversations] = useState([])
  const [selectedConversationId, setSelectedConversationId] = useState(null)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [loadingConversationId, setLoadingConversationId] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [isCreatingChat, setIsCreatingChat] = useState(false)
  const [isDeletingChat, setIsDeletingChat] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [documentPanelOpen, setDocumentPanelOpen] = useState(true)
  const [mobileDocumentPanelOpen, setMobileDocumentPanelOpen] = useState(false)
  const [pdfUploadOpen, setPdfUploadOpen] = useState(false)
  const [pdfReplacement, setPdfReplacement] = useState(null)
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [sendingConversationId, setSendingConversationId] = useState(null)
  const [isUploadingPdf, setIsUploadingPdf] = useState(false)
  const creatingChatRef = useRef(false)
  const deletingChatRef = useRef(false)
  const sendingChatRef = useRef(null)
  const selectedConversationIdRef = useRef(selectedConversationId)

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedConversationId) ?? null
  const activePdf = selectedConversation?.pdf ?? null

  function selectConversation(id) {
    selectedConversationIdRef.current = id
    setSelectedConversationId(id)
  }

  useEffect(() => {
    let active = true

    async function loadSavedChats() {
      setIsLoadingConversations(true)
      setLoadError('')

      try {
        const savedChats = await getChats()
        if (!active) return

        const documentResults = await Promise.all(
          savedChats.map(async (chat) => {
            try {
              return await getDocuments(chat.id)
            } catch (error) {
              if (active) {
                toast.error(
                  getApiErrorMessage(
                    error,
                    `Could not load documents for “${chat.title}”.`,
                  ),
                )
              }
              return []
            }
          }),
        )
        if (!active) return

        const loadedConversations = savedChats.map((chat, index) => {
          const documents = documentResults[index].map(mapApiDocument)
          return {
            ...mapApiChat(chat),
            documents,
            pdf: documents[0] ?? null,
          }
        })
        setConversations(loadedConversations)

        const firstChat = loadedConversations[0]
        if (!firstChat) {
          selectConversation(null)
          return
        }

        selectConversation(firstChat.id)
        setLoadingConversationId(firstChat.id)
        try {
          const [chat, messages] = await Promise.all([
            getChat(firstChat.id),
            getMessages(firstChat.id),
          ])
          if (!active) return

          setConversations((current) =>
            current.map((conversation) =>
              conversation.id === firstChat.id
                ? hydrateConversation(chat, messages, documentResults[0] ?? [])
                : conversation,
            ),
          )
        } catch (error) {
          if (active) {
            toast.error(getApiErrorMessage(error, 'Could not load this conversation.'))
          }
        } finally {
          if (active) {
            setLoadingConversationId((current) =>
              current === firstChat.id ? null : current,
            )
          }
        }
      } catch (error) {
        if (active) {
          const message = getApiErrorMessage(error, 'Could not load saved conversations.')
          setLoadError(message)
          toast.error(message)
        }
      } finally {
        if (active) setIsLoadingConversations(false)
      }
    }

    void loadSavedChats()
    return () => {
      active = false
    }
  }, [loadAttempt])

  function handleRetryLoad() {
    setLoadAttempt((attempt) => attempt + 1)
  }

  function updateConversation(id, update) {
    setConversations((current) =>
      sortByLastActivity(
        current.map((conversation) =>
          conversation.id === id ? update(conversation) : conversation,
        ),
      ),
    )
  }

  async function loadConversation(id) {
    const [chat, messages, documents] = await Promise.all([
      getChat(id),
      getMessages(id),
      getDocuments(id),
    ])
    return hydrateConversation(chat, messages, documents)
  }

  async function createAndSelectConversation() {
    if (creatingChatRef.current) return null

    creatingChatRef.current = true
    setIsCreatingChat(true)
    try {
      const savedChat = await createChat()
      const conversation = mapApiChat(savedChat)
      setConversations((current) => sortByLastActivity([conversation, ...current]))
      selectConversation(conversation.id)
      setDraft('')
      setSearch('')
      setMobileSidebarOpen(false)
      return conversation
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not create the chat.'))
      return null
    } finally {
      creatingChatRef.current = false
      setIsCreatingChat(false)
    }
  }

  function handleNewChat() {
    void createAndSelectConversation()
  }

  async function handleSelectConversation(id) {
    selectConversation(id)
    setDraft('')

    setLoadingConversationId(id)
    try {
      const loadedConversation = await loadConversation(id)
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === id ? loadedConversation : conversation,
        ),
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not open this conversation.'))
    } finally {
      setLoadingConversationId((current) => (current === id ? null : current))
    }
  }

  async function handleRenameConversation(id, title) {
    try {
      const savedChat = await updateChat(id, title)
      setConversations((current) =>
        sortByLastActivity(
          current.map((conversation) =>
            conversation.id === id
              ? {
                  ...conversation,
                  title: savedChat.title,
                  createdAt: savedChat.created_at,
                  lastActivityAt: savedChat.updated_at,
                }
              : conversation,
          ),
        ),
      )
      return true
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not rename the chat.'))
      return false
    }
  }

  async function handleDeleteConversation(id) {
    if (deletingChatRef.current) return

    deletingChatRef.current = true
    setIsDeletingChat(true)
    try {
      await deleteChat(id)
      const remaining = conversations.filter((conversation) => conversation.id !== id)
      setConversations(remaining)
      if (selectedConversationId === id) {
        if (remaining[0]) {
          void handleSelectConversation(remaining[0].id)
        } else {
          selectConversation(null)
          setLoadingConversationId(null)
        }
      }

      setDeleteCandidate(null)
      setDraft('')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not delete the chat.'))
    } finally {
      deletingChatRef.current = false
      setIsDeletingChat(false)
    }
  }

  async function handleFileSelected(file) {
    let conversation = selectedConversation
    if (!conversation) {
      conversation = await createAndSelectConversation()
      if (!conversation) return
    }

    if (conversation.pdf) {
      setPdfReplacement({
        conversationId: conversation.id,
        currentFileName: conversation.pdf.fileName,
        file,
      })
      setPdfUploadOpen(false)
      return
    }

    await attachPdfToConversation(conversation.id, file)
  }

  async function attachPdfToConversation(conversationId, file) {
    setIsUploadingPdf(true)
    try {
      const savedDocument = await uploadDocument(conversationId, file)
      const document = mapApiDocument(savedDocument)
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        pdf: document,
        documents: [document, ...conversation.documents],
        lastActivityAt: document.selectedAt,
      }))
      if (document.processingStatus === 'failed') {
        toast.error(
          'The PDF was uploaded, but processing failed. Replace it with another PDF before asking questions.',
        )
      } else if (document.processingStatus !== 'processed') {
        toast('The PDF is saved and is not ready for questions yet.')
      }
      setPdfUploadOpen(false)
      setMobileDocumentPanelOpen(false)
      return true
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not upload the PDF.'))
      return false
    } finally {
      setIsUploadingPdf(false)
    }
  }

  async function handleConfirmPdfReplacement() {
    if (!pdfReplacement || isUploadingPdf) return

    const { conversationId, file } = pdfReplacement
    const existingConversation = conversations.find(
      (conversation) => conversation.id === conversationId,
    )
    if (!existingConversation) return

    setIsUploadingPdf(true)
    let savedDocument
    try {
      savedDocument = await uploadDocument(conversationId, file)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not upload the replacement PDF.'))
      setIsUploadingPdf(false)
      return
    }

    const document = mapApiDocument(savedDocument)
    if (document.processingStatus === 'failed') {
      setPdfReplacement(null)
      try {
        await deleteDocument(document.documentId)
      } catch (cleanupError) {
        toast.error(
          `The replacement PDF could not be processed or removed: ${getApiErrorMessage(cleanupError, 'Could not clean up the failed replacement.')}`,
        )
        try {
          const loadedConversation = await loadConversation(conversationId)
          setConversations((current) =>
            current.map((conversation) =>
              conversation.id === conversationId ? loadedConversation : conversation,
            ),
          )
        } catch (refreshError) {
          toast.error(
            getApiErrorMessage(
              refreshError,
              'Could not refresh the conversation after the failed replacement.',
            ),
          )
        }
      }
      if (document.processingStatus === 'failed') {
        toast.error(
          'The replacement PDF could not be processed. The current PDF and messages were kept.',
        )
      }
      setIsUploadingPdf(false)
      return
    }

    updateConversation(conversationId, (conversation) => ({
      ...conversation,
      pdf: document,
      documents: [document, ...conversation.documents],
      lastActivityAt: document.selectedAt,
    }))
    setPdfReplacement(null)

    try {
      for (const message of existingConversation.messages) {
        await deleteMessage(message.id)
      }
      const savedChat = await updateChat(conversationId, 'New chat')
      for (const oldDocument of existingConversation.documents) {
        await deleteDocument(oldDocument.documentId)
      }
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        title: savedChat.title,
        createdAt: savedChat.created_at,
        lastActivityAt: savedChat.updated_at,
        messages: [],
        documents: [document],
        pdf: document,
      }))
      setMobileDocumentPanelOpen(false)
    } catch (error) {
      toast.error(
        `The replacement PDF was saved, but conversation cleanup failed: ${getApiErrorMessage(error, 'Could not clear the previous conversation data.')}`,
      )
      try {
        const loadedConversation = await loadConversation(conversationId)
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId ? loadedConversation : conversation,
          ),
        )
      } catch (refreshError) {
        toast.error(
          getApiErrorMessage(
            refreshError,
            'Could not refresh the conversation after replacing its PDF.',
          ),
        )
      }
    } finally {
      setIsUploadingPdf(false)
    }
  }

  async function handleCreateConversationForPdf() {
    if (!pdfReplacement) return

    const file = pdfReplacement.file
    const conversation = await createAndSelectConversation()
    if (!conversation) return

    setPdfReplacement(null)
    await attachPdfToConversation(conversation.id, file)
  }

  async function handleRemovePdf() {
    if (!selectedConversation) return

    try {
      for (const document of selectedConversation.documents) {
        await deleteDocument(document.documentId)
      }
      updateConversation(selectedConversation.id, (conversation) => ({
        ...conversation,
        pdf: null,
        documents: [],
      }))
      setMobileDocumentPanelOpen(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not remove the PDF.'))
      try {
        const loadedConversation = await loadConversation(selectedConversation.id)
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === loadedConversation.id ? loadedConversation : conversation,
          ),
        )
      } catch (refreshError) {
        toast.error(
          getApiErrorMessage(refreshError, 'Could not refresh the conversation.'),
        )
      }
    }
  }

  async function updateTitleFromQuestion(conversation, conversationId, content) {
    if (conversation.title !== 'New chat') return

    const title = content.length > 36 ? `${content.slice(0, 36).trimEnd()}…` : content
    try {
      const savedChat = await updateChat(conversationId, title)
      updateConversation(conversationId, (current) => ({
        ...current,
        title: savedChat.title,
        createdAt: savedChat.created_at,
        lastActivityAt: savedChat.updated_at,
      }))
    } catch (error) {
      toast.error(
        `Message saved, but the chat title could not be updated: ${getApiErrorMessage(error, 'Could not save the chat title.')}`,
      )
    }
  }

  async function handleSendMessage() {
    const content = draft.trim()
    const conversation = selectedConversation
    if (
      !content ||
      !conversation?.documents.some(
        (document) =>
          document.source === 'backend' && document.processingStatus === 'processed',
      ) ||
      sendingChatRef.current !== null
    ) return

    const conversationId = conversation.id
    const existingMessageIds = new Set(
      conversation.messages.map((message) => String(message.id)),
    )
    sendingChatRef.current = conversationId
    setSendingConversationId(conversationId)

    try {
      const response = await askQuestion(conversationId, content)
      const messages = [
        mapApiMessage(response.user_message),
        mapApiMessage(
          response.assistant_message,
          (response.sources ?? []).map(mapApiSource),
        ),
      ]
      updateConversation(conversationId, (current) => ({
        ...current,
        messages: messages.reduce(
          (allMessages, message) =>
            allMessages.some((item) => item.id === message.id)
              ? allMessages
              : [...allMessages, message],
          current.messages,
        ),
        lastActivityAt: response.assistant_message.created_at,
      }))
      if (selectedConversationIdRef.current === conversationId) setDraft('')
      await updateTitleFromQuestion(conversation, conversationId, content)
    } catch (error) {
      try {
        const savedMessages = (await getMessages(conversationId)).map((message) => {
          const mappedMessage = mapApiMessage(message)
          const previousMessage = conversation.messages.find(
            (item) => String(item.id) === String(message.id),
          )
          return previousMessage?.sources?.length
            ? { ...mappedMessage, sources: previousMessage.sources }
            : mappedMessage
        })
        const questionWasSaved = savedMessages.some(
          (message) =>
            !existingMessageIds.has(String(message.id)) &&
            message.role === 'user' &&
            message.content === content,
        )
        updateConversation(conversationId, (current) => ({
          ...current,
          messages: savedMessages,
          lastActivityAt:
            savedMessages[savedMessages.length - 1]?.createdAt ?? current.lastActivityAt,
        }))
        if (questionWasSaved && selectedConversationIdRef.current === conversationId) {
          setDraft('')
        }
        if (questionWasSaved) {
          await updateTitleFromQuestion(conversation, conversationId, content)
        }
      } catch (refreshError) {
        toast.error(
          getApiErrorMessage(refreshError, 'Could not refresh saved messages after the failed request.'),
        )
      }
      toast.error(getApiErrorMessage(error, 'Could not get an answer from this PDF.'))
    } finally {
      sendingChatRef.current = null
      setSendingConversationId(null)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <Toaster position="top-right" />
      <div className="dashboard-shell relative isolate flex h-[100dvh] min-h-0 w-full overflow-hidden text-zinc-100">
        <DashboardAtmosphere />
        <motion.aside
          animate={{ width: sidebarCollapsed ? 76 : 276 }}
          className="relative z-10 hidden h-full min-h-0 shrink-0 overflow-hidden md:block"
          initial={false}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <Sidebar
            collapsed={sidebarCollapsed}
            conversations={conversations}
            isCreatingChat={isCreatingChat}
            isLoadingConversations={isLoadingConversations}
            loadError={loadError}
            onNewChat={handleNewChat}
            onRetryLoad={handleRetryLoad}
            onRename={handleRenameConversation}
            onRequestDelete={setDeleteCandidate}
            onSelectConversation={handleSelectConversation}
            onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
            search={search}
            selectedConversationId={selectedConversationId}
            setSearch={setSearch}
          />
        </motion.aside>

        <div className="relative z-10 flex min-h-0 min-w-0 flex-1">
          <ChatWindow
            conversation={selectedConversation}
            documentPanelOpen={documentPanelOpen}
            draft={draft}
            isLoading={
              isLoadingConversations ||
              (selectedConversationId !== null &&
                loadingConversationId === selectedConversationId)
            }
            onChangeDraft={setDraft}
            onFileSelected={handleFileSelected}
            onOpenDocumentDrawer={() => setMobileDocumentPanelOpen(true)}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onOpenUpload={() => setPdfUploadOpen(true)}
            onSendMessage={handleSendMessage}
            onSelectQuestion={setDraft}
            onToggleDocumentPanel={() => setDocumentPanelOpen((open) => !open)}
            isSending={sendingConversationId === selectedConversationId}
          />

          <AnimatePresence initial={false}>
            {documentPanelOpen && (
              <motion.aside
                animate={{ opacity: 1, width: 300 }}
                className="hidden h-full shrink-0 overflow-hidden xl:block"
                exit={{ opacity: 0, width: 0 }}
                initial={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.24, ease: 'easeInOut' }}
              >
                <div className="h-full w-[300px]">
                  <DocumentPanel
                    onClose={() => setDocumentPanelOpen(false)}
                    onRemove={handleRemovePdf}
                    onUpload={() => setPdfUploadOpen(true)}
                    pdf={activePdf}
                  />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {mobileSidebarOpen && (
            <motion.div
              className="fixed inset-0 z-50 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button
                aria-label="Close conversations sidebar"
                className="absolute inset-0 bg-black/65 backdrop-blur-sm"
                onClick={() => setMobileSidebarOpen(false)}
                type="button"
              />
              <motion.aside
                animate={{ x: 0 }}
                className="absolute inset-y-0 left-0 w-[min(86vw,300px)] shadow-2xl"
                exit={{ x: '-100%' }}
                initial={{ x: '-100%' }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                <Sidebar
                  conversations={conversations}
                  isCreatingChat={isCreatingChat}
                  isLoadingConversations={isLoadingConversations}
                  isMobile
                  loadError={loadError}
                  onCloseMobile={() => setMobileSidebarOpen(false)}
                  onNewChat={handleNewChat}
                  onRetryLoad={handleRetryLoad}
                  onRename={handleRenameConversation}
                  onRequestDelete={setDeleteCandidate}
                  onSelectConversation={handleSelectConversation}
                  search={search}
                  selectedConversationId={selectedConversationId}
                  setSearch={setSearch}
                />
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {mobileDocumentPanelOpen && (
            <motion.div
              className="fixed inset-0 z-50 xl:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button
                aria-label="Close document information"
                className="absolute inset-0 bg-black/65 backdrop-blur-sm"
                onClick={() => setMobileDocumentPanelOpen(false)}
                type="button"
              />
              <motion.aside
                animate={{ x: 0 }}
                className="absolute inset-y-0 right-0 w-[min(88vw,340px)] shadow-2xl"
                exit={{ x: '100%' }}
                initial={{ x: '100%' }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                <DocumentPanel
                  isMobile
                  onClose={() => setMobileDocumentPanelOpen(false)}
                  onRemove={handleRemovePdf}
                  onUpload={() => {
                    setMobileDocumentPanelOpen(false)
                    setPdfUploadOpen(true)
                  }}
                  pdf={activePdf}
                />
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <PDFUpload
          isOpen={pdfUploadOpen}
          isUploading={isUploadingPdf}
          modal
          onClose={() => setPdfUploadOpen(false)}
          onFileSelected={handleFileSelected}
          onRemove={handleRemovePdf}
          pdf={activePdf}
        />

        <AnimatePresence>
          {deleteCandidate && (
            <ConfirmDeleteDialog
              conversation={deleteCandidate}
              isDeleting={isDeletingChat}
              onCancel={() => setDeleteCandidate(null)}
              onConfirm={handleDeleteConversation}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {pdfReplacement && (
            <Suspense fallback={null}>
              <ConfirmReplacePdfDialog
                currentFileName={pdfReplacement.currentFileName}
                newFileName={pdfReplacement.file.name}
                isUploading={isUploadingPdf}
                onCancel={() => setPdfReplacement(null)}
                onCreateNew={handleCreateConversationForPdf}
                onReplace={handleConfirmPdfReplacement}
              />
            </Suspense>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

export default Dashboard
