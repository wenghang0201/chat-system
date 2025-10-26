import { defineStore } from 'pinia'
import type { Message } from '@/types/message'
import { MessageStatus } from '@/types/message'

export const useMessageStore = defineStore('message', () => {
  // State
  const messagesByChatId = ref<Record<string, Message[]>>({})
  const isLoadingMore = ref(false)

  // Getters
  function getMessages(chatId: string): Message[] {
    return messagesByChatId.value[chatId] || []
  }

  function getMessageById(messageId: string): Message | undefined {
    for (const messages of Object.values(messagesByChatId.value)) {
      const message = messages.find(m => m.id === messageId)
      if (message) return message
    }
    return undefined
  }

  // Actions
  function loadMessages(chatId: string, messages: Message[]) {
    messagesByChatId.value[chatId] = messages.sort((a, b) => a.timestamp - b.timestamp)
  }

  function addMessage(message: Message) {
    const chatId = message.chatId
    if (!messagesByChatId.value[chatId]) {
      messagesByChatId.value[chatId] = []
    }
    messagesByChatId.value[chatId].push(message)
  }

  function updateMessage(messageId: string, updates: Partial<Message>) {
    for (const chatId in messagesByChatId.value) {
      const messages = messagesByChatId.value[chatId]
      const index = messages.findIndex(m => m.id === messageId)
      if (index !== -1) {
        messagesByChatId.value[chatId][index] = {
          ...messages[index],
          ...updates,
        }
        break
      }
    }
  }

  function deleteMessage(messageId: string) {
    for (const chatId in messagesByChatId.value) {
      const messages = messagesByChatId.value[chatId]
      const index = messages.findIndex(m => m.id === messageId)
      if (index !== -1) {
        messagesByChatId.value[chatId].splice(index, 1)
        break
      }
    }
  }

  function markAsDelivered(messageId: string) {
    updateMessage(messageId, { status: MessageStatus.DELIVERED })
  }

  function markAsRead(chatId: string) {
    const messages = messagesByChatId.value[chatId]
    if (messages) {
      messages.forEach(message => {
        if (message.status !== MessageStatus.READ) {
          message.status = MessageStatus.READ
        }
      })
    }
  }

  function markChatMessagesAsRead(chatId: string, currentUserId: string) {
    const messages = messagesByChatId.value[chatId]
    if (messages) {
      messages.forEach(message => {
        // Only mark messages sent by others as read
        if (message.senderId !== currentUserId && message.status !== MessageStatus.READ) {
          message.status = MessageStatus.READ
        }
      })
    }
  }

  function loadMoreMessages(chatId: string, olderMessages: Message[]) {
    if (!messagesByChatId.value[chatId]) {
      messagesByChatId.value[chatId] = []
    }
    // Prepend older messages
    messagesByChatId.value[chatId] = [
      ...olderMessages.sort((a, b) => a.timestamp - b.timestamp),
      ...messagesByChatId.value[chatId],
    ]
  }

  return {
    messagesByChatId,
    isLoadingMore,
    getMessages,
    getMessageById,
    loadMessages,
    addMessage,
    updateMessage,
    deleteMessage,
    markAsDelivered,
    markAsRead,
    markChatMessagesAsRead,
    loadMoreMessages,
  }
})
