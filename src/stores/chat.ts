import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Chat } from '@/types/chat'
import type { Message } from '@/types/message'

export const useChatStore = defineStore('chat', () => {
  const chats = ref<Chat[]>([])
  const currentChatId = ref<string | null>(null)
  const searchQuery = ref('')
  const isLoading = ref(false)

  const sortedChats = computed(() => {
    return [...chats.value].sort((a, b) => {
      return b.updatedAt - a.updatedAt
    })
  })

  const filteredChats = computed(() => {
    if (!searchQuery.value.trim()) {
      return sortedChats.value
    }

    const query = searchQuery.value.toLowerCase()
    return sortedChats.value.filter(chat => {
      return chat.name.toLowerCase().includes(query) ||
             chat.lastMessage?.content.toLowerCase().includes(query)
    })
  })

  const currentChat = computed(() => {
    return chats.value.find(c => c.id === currentChatId.value)
  })

  const totalUnreadCount = computed(() => {
    return chats.value.reduce((sum, chat) => sum + chat.unreadCount, 0)
  })

  function getChatById(chatId: string): Chat | undefined {
    return chats.value.find(c => c.id === chatId)
  }

  // Actions
  function loadChats(chatList: Chat[]) {
    chats.value = chatList
  }

  function addChat(chat: Chat) {
    chats.value.unshift(chat)
  }

  function updateChat(chatId: string, updates: Partial<Chat>) {
    const index = chats.value.findIndex(c => c.id === chatId)
    if (index !== -1) {
      chats.value[index] = {
        ...chats.value[index],
        ...updates,
      }
    }
  }

  function updateLastMessage(chatId: string, message: Message) {
    const chat = chats.value.find(c => c.id === chatId)
    if (chat) {
      chat.lastMessage = message
      chat.updatedAt = message.timestamp
    }
  }

  function deleteChat(chatId: string) {
    const index = chats.value.findIndex(c => c.id === chatId)
    if (index !== -1) {
      chats.value.splice(index, 1)
    }
  }

  function markAsRead(chatId: string) {
    const chat = chats.value.find(c => c.id === chatId)
    if (chat) {
      chat.unreadCount = 0
    }
  }

  function incrementUnread(chatId: string) {
    const chat = chats.value.find(c => c.id === chatId)
    if (chat) {
      chat.unreadCount++
    }
  }

  function setCurrentChatId(chatId: string | null) {
    currentChatId.value = chatId
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  return {
    chats,
    currentChatId,
    searchQuery,
    isLoading,
    sortedChats,
    filteredChats,
    currentChat,
    totalUnreadCount,
    getChatById,
    loadChats,
    addChat,
    updateChat,
    updateLastMessage,
    deleteChat,
    markAsRead,
    incrementUnread,
    setCurrentChatId,
    setSearchQuery,
  }
})
