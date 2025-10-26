<template>
  <van-swipe-cell>
    <div class="chat-list-item" @click="handleClick">
      <div class="avatar-container">
        <Avatar
          :src="chat.avatar"
          :name="chat.name"
          :size="48"
        />
        <van-badge
          v-if="chat.unreadCount > 0"
          :content="chat.unreadCount > 99 ? '99+' : chat.unreadCount"
          max="99"
          color="var(--chat-badge-bg)"
          class="unread-badge"
        />
      </div>

      <div class="chat-info">
        <div class="chat-header">
          <span class="chat-name">{{ chat.name }}</span>
          <span class="chat-time">{{ formattedTime }}</span>
        </div>

        <div class="chat-footer">
          <div class="last-message">
            <span v-if="chat.lastMessage" class="message-preview">
              {{ getMessagePreview() }}
            </span>
            <span v-else class="message-preview no-messages">暂无消息</span>
          </div>
        </div>
      </div>
    </div>

    <template #right>
      <van-button
        square
        type="danger"
        text="删除"
        class="swipe-button"
        @click="handleDelete"
      />
    </template>
  </van-swipe-cell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Chat } from '@/types/chat'
import { MessageType } from '@/types/message'
import { formatChatTime } from '@/utils/dateFormat'
import Avatar from '@/components/common/Avatar.vue'

interface Props {
  chat: Chat
}

const props = defineProps<Props>()
const emit = defineEmits<{
  delete: [chatId: string]
}>()

const router = useRouter()

const formattedTime = computed(() => {
  if (!props.chat.lastMessage) {
    return formatChatTime(props.chat.updatedAt)
  }
  return formatChatTime(props.chat.lastMessage.timestamp)
})

const getMessagePreview = (): string => {
  const msg = props.chat.lastMessage
  if (!msg) return ''

  switch (msg.type) {
    case MessageType.TEXT:
      return msg.content
    case MessageType.IMAGE:
      return '[图片]'
    case MessageType.VIDEO:
      return '[视频]'
    case MessageType.VOICE:
      return '[语音]'
    case MessageType.FILE:
      return '[文件]'
    default:
      return msg.content
  }
}

const handleClick = () => {
  router.push({
    name: 'ChatDetail',
    params: { id: props.chat.id },
  })
}

const handleDelete = () => {
  emit('delete', props.chat.id)
}
</script>

<style scoped>
.chat-list-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: var(--chat-card-bg, #fff);
  cursor: pointer;
  transition: background-color 0.2s;
}

.chat-list-item:active {
  background-color: var(--chat-hover-bg, #f7f8fa);
}

.avatar-container {
  position: relative;
  flex-shrink: 0;
}

.unread-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  transform: scale(0.9);
}

.chat-info {
  flex: 1;
  margin-left: 12px;
  min-width: 0;
  overflow: hidden;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.chat-name {
  font-size: 16px;
  font-weight: 500;
  color: #323233;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-time {
  font-size: 12px;
  color: #969799;
  flex-shrink: 0;
  margin-left: 8px;
}

.chat-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.last-message {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.message-preview {
  font-size: 14px;
  color: #969799;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message-preview.no-messages {
  font-style: italic;
  color: #c8c9cc;
}

.swipe-button {
  height: 100%;
}
</style>
