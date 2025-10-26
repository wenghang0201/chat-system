import type { Message } from './message'

export interface Chat {
  id: string
  name: string          // Contact name
  avatar: string
  otherUserId: string   // The other user in this private chat
  lastMessage?: Message
  unreadCount: number
  createdAt: number
  updatedAt: number
}
