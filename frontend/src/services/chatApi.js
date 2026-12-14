import { apiClient } from '../config/api.js'

export async function getChats() {
  const response = await apiClient.get('/chats')
  return response.data
}

export async function createChat() {
  const response = await apiClient.post('/chats')
  return response.data
}

export async function getChat(chatId) {
  const response = await apiClient.get(`/chats/${chatId}`)
  return response.data
}

export async function updateChat(chatId, title) {
  const response = await apiClient.patch(`/chats/${chatId}`, { title })
  return response.data
}

export async function deleteChat(chatId) {
  const response = await apiClient.delete(`/chats/${chatId}`)
  return response.data
}

export async function getMessages(chatId) {
  const response = await apiClient.get(`/chats/${chatId}/messages`)
  return response.data
}

export async function createMessage(chatId, { role, content }) {
  const response = await apiClient.post(`/chats/${chatId}/messages`, { role, content })
  return response.data
}

export async function askQuestion(chatId, question) {
  const response = await apiClient.post(`/chats/${chatId}/questions`, { question })
  return response.data
}

export async function deleteMessage(messageId) {
  const response = await apiClient.delete(`/messages/${messageId}`)
  return response.data
}

export async function uploadDocument(chatId, file) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await apiClient.post(`/chats/${chatId}/documents`, formData)
  return response.data
}

export async function getDocuments(chatId) {
  const response = await apiClient.get(`/chats/${chatId}/documents`)
  return response.data
}

export async function deleteDocument(documentId) {
  const response = await apiClient.delete(`/documents/${documentId}`)
  return response.data
}
