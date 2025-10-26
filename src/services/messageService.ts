import { mockApi } from './mockApi'
import type { Message } from '@/types/message'
import { MessageType, MessageStatus } from '@/types/message'

export const messageService = {
  /**
   * 加载消息（分页）
   * @param chatId 聊天ID
   * @param page 页码（从1开始，默认为1）
   * @param limit 每页消息数量（默认30条）
   */
  async loadMessages(chatId: string, page: number = 1, limit: number = 30): Promise<Message[]> {
    try {
      const messages = await mockApi.fetchMessages(chatId, page, limit)
      return messages
    } catch (error) {
      console.error('加载消息失败:', error)
      throw error
    }
  },

  /**
   * 发送消息
   */
  async sendTextMessage(chatId: string, senderId: string, content: string): Promise<Message> {
    try {
      const message = await mockApi.sendMessage({
        chatId,
        senderId,
        type: MessageType.TEXT,
        content,
        isEdited: false,
      })
      return message
    } catch (error) {
      console.error('发送文本消息失败:', error)
      throw error
    }
  },

  /**
   * 发送图片消息
   */
  async sendImageMessage(chatId: string, senderId: string, imageUrl: string, thumbnail?: string): Promise<Message> {
    try {
      const message = await mockApi.sendMessage({
        chatId,
        senderId,
        type: MessageType.IMAGE,
        content: imageUrl,
        thumbnail,
        isEdited: false,
      })
      return message
    } catch (error) {
      console.error('发送图片消息失败:', error)
      throw error
    }
  },

  /**
   * 发送视频消息
   */
  async sendVideoMessage(
    chatId: string,
    senderId: string,
    videoUrl: string,
    thumbnail?: string,
    duration?: number
  ): Promise<Message> {
    try {
      const message = await mockApi.sendMessage({
        chatId,
        senderId,
        type: MessageType.VIDEO,
        content: videoUrl,
        thumbnail,
        duration,
        isEdited: false,
      })
      return message
    } catch (error) {
      console.error('发送视频消息失败:', error)
      throw error
    }
  },

  /**
   * 发送语音消息
   */
  async sendVoiceMessage(chatId: string, senderId: string, audioUrl: string, duration: number): Promise<Message> {
    try {
      const message = await mockApi.sendMessage({
        chatId,
        senderId,
        type: MessageType.VOICE,
        content: audioUrl,
        duration,
        isEdited: false,
      })
      return message
    } catch (error) {
      console.error('发送语音消息失败:', error)
      throw error
    }
  },

  /**
   * 删除消息
   */
  async deleteMessage(messageId: string): Promise<void> {
    try {
      await mockApi.deleteMessage(messageId)
    } catch (error) {
      console.error('删除消息失败:', error)
      throw error
    }
  },

  /**
   * 标记消息为已读
   */
  async markAsRead(chatId: string): Promise<void> {
    try {
      await mockApi.markMessagesAsRead(chatId)
    } catch {
      //
    }
  },
}
