import { mockApi } from './mockApi'
import type { Chat } from '@/types/chat'

export const chatService = {
  async loadChats(): Promise<Chat[]> {
    try {
      const chats = await mockApi.fetchChats()
      return chats
    } catch (error) {
      console.error('加载聊天列表失败:', error)
      throw error
    }
  },

  async deleteChat(chatId: string): Promise<void> {
    try {
      await mockApi.deleteChat(chatId)
    } catch (error) {
      throw error
    }
  },

  async markAsRead(chatId: string): Promise<void> {
    try {
      await mockApi.markMessagesAsRead(chatId)
    } catch (error) {
      throw error
    }
  },

  async searchChats(query: string): Promise<Chat[]> {
    try {
      const results = await mockApi.searchChats(query)
      return results
    } catch (error) {
      console.error('搜索聊天失败:', error)
      throw error
    }
  },
}
