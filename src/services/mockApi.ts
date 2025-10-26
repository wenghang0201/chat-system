import type { Chat } from '@/types/chat'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'
import { generateMessages, initializeMockData } from '@/utils/mockData'
import { MessageStatus } from '@/types/message'

// In-memory mock data storage
let mockData = initializeMockData()

// Simulate network delay
const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Mock API Service
 * This simulates backend API calls with in-memory data
 * When integrating with real API, replace these functions with actual HTTP requests
 */

export const mockApi = {
  /**
   * Fetch all chats for current user
   */
  async fetchChats(): Promise<Chat[]> {
    await delay()
    return Promise.resolve([...mockData.chats])
  },

  /**
   * 获取消息列表（支持分页）
   * @param chatId 聊天ID
   * @param page 页码（从1开始）
   * @param limit 每页消息数量
   */
  async fetchMessages(chatId: string, page: number = 1, limit: number = 30): Promise<Message[]> {
    await delay()

    const chat = mockData.chats.find(c => c.id === chatId)
    if (!chat) {
      return Promise.reject(new Error('Chat not found'))
    }

    const messages = generateMessages(chatId, [mockData.currentUserId, chat.otherUserId], limit)

    // 模拟分页：根据页码调整时间戳
    if (page > 1) {
      const timeOffset = (page - 1) * limit * 60000 // 每条消息间隔1分钟
      messages.forEach((msg) => {
        msg.timestamp = msg.timestamp - timeOffset
      })
    }

    return Promise.resolve(messages)
  },

  async sendMessage(message: Omit<Message, 'id' | 'timestamp' | 'status'>): Promise<Message> {
    await delay(500)

    const newMessage: Message = {
      ...message,
      id: `msg-${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      status: MessageStatus.SENT,
    }

    const chat = mockData.chats.find(c => c.id === message.chatId)
    if (chat) {
      chat.lastMessage = newMessage
      chat.updatedAt = newMessage.timestamp
    }

    setTimeout(() => {
      newMessage.status = MessageStatus.DELIVERED
    }, 1000)

    setTimeout(() => {
      newMessage.status = MessageStatus.READ
    }, 2000)

    return Promise.resolve(newMessage)
  },

  async updateMessage(messageId: string, content: string): Promise<Message> {
    await delay()

    const updatedMessage: Message = {
      id: messageId,
      chatId: '',
      senderId: mockData.currentUserId,
      type: 'text' as any,
      content,
      timestamp: Date.now(),
      status: MessageStatus.SENT,
      isEdited: true,
    }

    return Promise.resolve(updatedMessage)
  },

  async deleteMessage(messageId: string): Promise<void> {
    await delay()
    return Promise.resolve()
  },

  async markMessagesAsRead(chatId: string): Promise<void> {
    await delay(200)

    const chat = mockData.chats.find(c => c.id === chatId)
    if (chat) {
      chat.unreadCount = 0
    }

    return Promise.resolve()
  },

  async fetchContacts(): Promise<User[]> {
    await delay()
    return Promise.resolve([...mockData.users])
  },

  async deleteChat(chatId: string): Promise<void> {
    await delay()
    mockData.chats = mockData.chats.filter(c => c.id !== chatId)
    return Promise.resolve()
  },

  async searchChats(query: string): Promise<Chat[]> {
    await delay(300)

    const lowerQuery = query.toLowerCase()
    const results = mockData.chats.filter(chat => {
      return chat.name.toLowerCase().includes(lowerQuery) ||
             chat.lastMessage?.content.toLowerCase().includes(lowerQuery)
    })

    return Promise.resolve(results)
  },

  getCurrentUserId(): string {
    return mockData.currentUserId
  },
}

export { mockData }
