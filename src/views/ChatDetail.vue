<template>
  <div class="chat-detail-view">
    <NavBar
      :title="chatTitle"
      left-arrow
      fixed
      @click-left="goBack"
    />

    <div
      ref="messageListRef"
      class="message-list"
      @scroll="handleScroll"
    >
      <van-loading v-if="loadingMessages" type="spinner" size="24" color="var(--van-primary-color)" class="loading-indicator">
        加载消息中...
      </van-loading>

      <div v-else-if="messages.length > 0">
        <div v-if="loadingMore" class="load-more-indicator">
          <van-loading size="16" color="var(--van-primary-color)" />
          <span>加载中...</span>
        </div>

        <MessageBubble
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :is-sent="message.senderId === currentUserId"
          :sender="getSender(message.senderId)"
          @longpress="handleMessageLongPress"
        />
      </div>

      <EmptyState
        v-else
        description="暂无消息"
        image="chat-o"
      >
        <p>发送消息开始聊天</p>
      </EmptyState>
    </div>

    <div class="input-area">
      <MessageInput
        ref="messageInputRef"
        @send="handleSendMessage"
        @toggle-toolbar="showToolbar = true"
        @focus="handleInputFocus"
        @voice-start="handleVoiceStart"
        @voice-move="handleVoiceMove"
        @voice-end="handleVoiceEnd"
        @pause-recording="handlePauseRecording"
        @cancel-recording="handleCancelRecording"
        @send-recording="handleSendRecording"
      />
    </div>

    <ChatToolbar
      v-model:show="showToolbar"
      @select-image="handleSelectImage"
      @select-video="handleSelectVideo"
      @take-photo-video="handleTakePhotoVideo"
    />

    <CameraModal
      v-model:show="showCamera"
      @photo-captured="handlePhotoCaptured"
      @video-captured="handleVideoCaptured"
    />

    <van-action-sheet
      v-model:show="showMessageActions"
      :actions="messageActions"
      cancel-text="Cancel"
      @select="onMessageActionSelect"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showDialog } from 'vant'
import type { ActionSheetAction } from 'vant'
import { showNotify } from '@/utils/notify'
import { useChatStore } from '@/stores/chat'
import { useMessageStore } from '@/stores/message'
import { useUserStore } from '@/stores/user'
import { messageService } from '@/services/messageService'
import { chatService } from '@/services/chatService'
import { selectImage, selectVideo, fileToDataURL, createVideoThumbnail } from '@/utils/fileUpload'
import NavBar from '@/components/common/NavBar.vue'
import MessageBubble from '@/components/chat/MessageBubble.vue'
import MessageInput from '@/components/chat/MessageInput.vue'
import ChatToolbar from '@/components/chat/ChatToolbar.vue'
import CameraModal from '@/components/chat/CameraModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import type { Message } from '@/types/message'
import { useVoiceRecordingWorkflow } from '@/composables/useVoiceRecordingWorkflow'

interface Props {
  id: string
}

const props = defineProps<Props>()
const router = useRouter()

const chatStore = useChatStore()
const messageStore = useMessageStore()
const userStore = useUserStore()

const messageListRef = ref<HTMLElement>()
const messageInputRef = ref<InstanceType<typeof MessageInput>>()
const loadingMessages = ref(false)
const loadingMore = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const showToolbar = ref(false)
const showCamera = ref(false)
const showMessageActions = ref(false)
const selectedMessage = ref<Message | null>(null)

const voiceRecording = useVoiceRecordingWorkflow({
  onStateChange: (state) => {
    if (messageInputRef.value) {
      messageInputRef.value.updateRecordingState(state)
    }
  },
  onRecordingComplete: async (audioBlob, duration) => {
    await handleVoiceRecorded(audioBlob, duration)
    voiceRecording.reset()
  },
  onError: (error) => {
    showNotify({
      type: 'warning',
      message: error.message === '录音时长太短' ? '录音时长太短，请长按至少 1 秒' : '录音失败，请重试',
    })
  },
})

const currentUserId = computed(() => userStore.currentUser.id)
const currentChat = computed(() => chatStore.getChatById(props.id))
const messages = computed(() => messageStore.getMessages(props.id))

const chatTitle = computed(() => {
  if (!currentChat.value) return '聊天'
  return currentChat.value.name
})

const messageActions: ActionSheetAction[] = [
  { name: '删除', icon: 'delete-o', color: '#ee0a24' },
]

onMounted(async () => {
  chatStore.setCurrentChatId(props.id)
  currentPage.value = 1
  await loadMessages()
  scrollToBottom()

  // 标记消息为已读
  messageStore.markChatMessagesAsRead(props.id, currentUserId.value)
  chatStore.markAsRead(props.id)
  await chatService.markAsRead(props.id)
})

// 组件卸载时清理
watch(() => props.id, async (newId, oldId) => {
  if (newId !== oldId) {
    chatStore.setCurrentChatId(newId)
    currentPage.value = 1
    hasMore.value = true
    await loadMessages()
    scrollToBottom()
  }
})

const loadMessages = async () => {
  try {
    loadingMessages.value = true
    const msgs = await messageService.loadMessages(props.id, 1, 30)
    messageStore.loadMessages(props.id, msgs)
  } catch (error) {
    console.error('加载消息失败:', error)
    showNotify({
      type: 'danger',
      message: '加载消息失败',
    })
  } finally {
    loadingMessages.value = false
  }
}

const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return

  try {
    loadingMore.value = true

    // 保存滚动位置
    const scrollElement = messageListRef.value
    if (!scrollElement) return

    const previousScrollHeight = scrollElement.scrollHeight
    const previousScrollTop = scrollElement.scrollTop

    // 加载下一页
    currentPage.value += 1
    const olderMessages = await messageService.loadMessages(
      props.id,
      currentPage.value,
      20
    )

    if (olderMessages.length === 0) {
      hasMore.value = false
      currentPage.value -= 1 // 回退页码
    } else {
      messageStore.loadMoreMessages(props.id, olderMessages)

      // 恢复滚动位置
      await nextTick()
      const newScrollHeight = scrollElement.scrollHeight
      const heightDifference = newScrollHeight - previousScrollHeight
      scrollElement.scrollTop = previousScrollTop + heightDifference
    }
  } catch (error) {
    console.error('加载更多消息失败:', error)
  } finally {
    loadingMore.value = false
  }
}

const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement
  // 滚动到顶部时加载更多（50px阈值内）
  if (target.scrollTop <= 50 && hasMore.value && !loadingMore.value) {
    loadMore()
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight
  }
}

const handleSendMessage = async (text: string) => {
  try {
    const message = await messageService.sendTextMessage(
      props.id,
      currentUserId.value,
      text
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()
  } catch (error) {
    console.error('发送消息失败:', error)
    showNotify({
      type: 'danger',
      message: '发送消息失败',
    })
  }
}

const handleSelectImage = async () => {
  try {
    const file = await selectImage()
    if (!file) return

    const dataUrl = await fileToDataURL(file)

    const message = await messageService.sendImageMessage(
      props.id,
      currentUserId.value,
      dataUrl,
      dataUrl
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()

    showNotify({
      type: 'success',
      message: '图片已发送',
    })
  } catch (error) {
    console.error('发送图片失败:', error)
    showNotify({
      type: 'danger',
      message: '发送图片失败',
    })
  }
}

const handleSelectVideo = async () => {
  try {
    const file = await selectVideo()
    if (!file) return

    // 使用blob URL以提升大视频文件性能
    const videoUrl = URL.createObjectURL(file)
    const thumbnail = await createVideoThumbnail(file)

    // 获取实际视频时长
    const video = document.createElement('video')
    video.preload = 'metadata'

    const duration = await new Promise<number>((resolve) => {
      video.onloadedmetadata = () => {
        resolve(Math.floor(video.duration))
        URL.revokeObjectURL(video.src)
      }
      video.src = URL.createObjectURL(file)
    })

    const message = await messageService.sendVideoMessage(
      props.id,
      currentUserId.value,
      videoUrl,
      thumbnail,
      duration
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()

    showNotify({
      type: 'success',
      message: '视频已发送',
    })
  } catch (error) {
    console.error('发送视频失败:', error)
    showNotify({
      type: 'danger',
      message: '发送视频失败',
    })
  }
}

const handleTakePhotoVideo = () => {
  showCamera.value = true
}

const handlePhotoCaptured = async (dataUrl: string) => {
  try {
    const message = await messageService.sendImageMessage(
      props.id,
      currentUserId.value,
      dataUrl,
      dataUrl
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()

    showNotify({
      type: 'success',
      message: '照片已发送',
    })
  } catch (error) {
    console.error('发送照片失败:', error)
    showNotify({
      type: 'danger',
      message: '发送照片失败',
    })
  }
}

const handleVideoCaptured = async (videoBlob: Blob, duration: number, thumbnail: string) => {
  try {
    // 转换blob为blob URL用于显示
    const videoUrl = URL.createObjectURL(videoBlob)

    const message = await messageService.sendVideoMessage(
      props.id,
      currentUserId.value,
      videoUrl,
      thumbnail,
      duration
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()

    showNotify({
      type: 'success',
      message: '视频已发送',
    })
  } catch (error) {
    console.error('发送视频失败:', error)
    showNotify({
      type: 'danger',
      message: '发送视频失败',
    })
  }
}

const handleVoiceStart = async (event: TouchEvent | MouseEvent) => {
  await voiceRecording.startRecording(event)
}

const handleVoiceMove = (event: TouchEvent | MouseEvent) => {
  voiceRecording.handleMove(event)
}

const handleVoiceEnd = () => {
  voiceRecording.handleRelease()
}

const handlePauseRecording = () => {
  voiceRecording.pauseRecording()
}

const handleCancelRecording = () => {
  voiceRecording.cancelRecording()
}

const handleSendRecording = () => {
  voiceRecording.sendRecording()
}

const handleVoiceRecorded = async (audioBlob: Blob, duration: number) => {
  try {
    const reader = new FileReader()
    const audioDataUrl = await new Promise<string>((resolve, reject) => {
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(audioBlob)
    })

    const message = await messageService.sendVoiceMessage(
      props.id,
      currentUserId.value,
      audioDataUrl,
      duration
    )

    messageStore.addMessage(message)
    chatStore.updateLastMessage(props.id, message)

    await nextTick()
    scrollToBottom()
  } catch (error) {
    showNotify({
      type: 'danger',
      message: '发送语音消息失败',
    })
  }
}

const handleInputFocus = () => {
  scrollToBottom()
}

const getSender = (senderId: string) => {
  return userStore.getUserById(senderId)
}

const handleMessageLongPress = (message: Message) => {
  selectedMessage.value = message
  showMessageActions.value = true
}

const onMessageActionSelect = async (action: ActionSheetAction) => {
  if (!selectedMessage.value) return

  switch (action.name) {
    case '删除':
      showMessageActions.value = false

      if (selectedMessage.value.senderId !== currentUserId.value) {
        showNotify({ type: 'warning', message: '只能删除自己的消息' })
        return
      }

      showDialog({
        title: '删除消息',
        message: '确定要删除这条消息吗？',
        showCancelButton: true,
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        confirmButtonColor: '#ee0a24',
      }).then(async () => {
        try {
          await messageService.deleteMessage(selectedMessage.value!.id)
          messageStore.deleteMessage(selectedMessage.value!.id)
          showNotify({ type: 'success', message: '消息已删除' })
        } catch (error) {
          showNotify({ type: 'danger', message: '删除消息失败' })
        }
      }).catch(() => {
        // 用户取消
      })
      break
  }
}

const goBack = () => {
  router.back()
}
</script>

<style scoped>
.chat-detail-view {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  background-color: var(--chat-background, #f7f8fa);
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
  -webkit-overflow-scrolling: touch;
}

.loading-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  color: var(--chat-text-secondary, #969799);
}

.load-more-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  font-size: 13px;
  color: var(--chat-text-secondary, #969799);
}

.input-area {
  position: sticky;
  bottom: 0;
  width: 100%;
  background-color: var(--chat-card-bg, #fff);
  z-index: 10;
}
</style>
