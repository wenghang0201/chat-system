<template>
  <div
    class="message-bubble"
    :class="{ 'is-sent': isSent }"
    @touchstart="handleTouchStart"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchCancel"
    @contextmenu.prevent="handleLongPress"
  >
    <Avatar
      v-if="!isSent && sender"
      :src="sender.avatar"
      :name="sender.name"
      :size="32"
      class="message-avatar"
    />

    <div class="bubble-container">
      <div class="bubble-content" :class="`type-${message.type}`">
        <!-- 文本消息 -->
        <div v-if="message.type === 'text'" class="text-content">
          {{ message.content }}
        </div>

        <!-- 图片消息 -->
        <div v-else-if="message.type === 'image'" class="image-content">
          <van-image
            :src="message.content"
            fit="cover"
            :width="imageWidth"
            :height="imageHeight"
            @click="previewImage"
          />
        </div>

        <!-- 视频消息 -->
        <div v-else-if="message.type === 'video'" class="video-content">
          <div class="video-thumbnail" @click="playVideo">
            <van-image
              v-if="message.thumbnail"
              :src="message.thumbnail"
              fit="cover"
              :width="imageWidth"
              :height="imageHeight"
            />
            <van-icon name="play-circle-o" size="48" class="play-icon" />
            <span v-if="message.duration" class="duration">
              {{ formatDuration(message.duration) }}
            </span>
          </div>
        </div>

        <!-- 语音消息 -->
        <div v-else-if="message.type === 'voice'" class="voice-content" @click="toggleVoicePlayback">
          <van-icon
            :name="isVoicePlaying ? 'pause-circle' : 'play-circle'"
            size="24"
            :color="isSent ? 'var(--chat-sent-text)' : 'var(--van-primary-color)'"
          />
          <div class="voice-info">
            <div class="voice-waveform">
              <span
                v-for="i in 10"
                :key="i"
                class="waveform-bar"
                :class="{ active: isVoicePlaying }"
              />
            </div>
            <span class="voice-duration">{{ formatDuration(message.duration || 0) }}</span>
          </div>
          <audio
            ref="voiceAudioRef"
            :src="message.content"
            @ended="onVoiceEnded"
            @error="onAudioError"
            preload="metadata"
            playsinline
            webkit-playsinline
            x-webkit-airplay="allow"
            style="display: none;"
          />
        </div>

        <!-- 文件消息 -->
        <div v-else-if="message.type === 'file'" class="file-content">
          <van-icon name="description" size="24" />
          <span class="file-name">{{ message.content }}</span>
        </div>
      </div>

      <div class="bubble-footer">
        <span v-if="message.isEdited" class="edited-label">已编辑</span>
        <span class="message-time">{{ formattedTime }}</span>
        <MessageStatus v-if="isSent" :status="message.status" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { showImagePreview } from 'vant'
import type { Message } from '@/types/message'
import type { User } from '@/types/user'
import { formatMessageTime, formatDuration } from '@/utils/dateFormat'
import { useAppStore } from '@/stores/app'
import Avatar from '@/components/common/Avatar.vue'
import MessageStatus from '@/components/chat/MessageStatus.vue'

interface Props {
  message: Message
  isSent: boolean
  sender?: User
}

const props = defineProps<Props>()
const emit = defineEmits<{
  longpress: [message: Message]
}>()

const appStore = useAppStore()

const isVoicePlaying = ref(false)
const voiceAudioRef = ref<HTMLAudioElement | null>(null)

const formattedTime = computed(() => formatMessageTime(props.message.timestamp))

const imageWidth = computed(() => Math.min(appStore.show_width * 0.5, 200))
const imageHeight = computed(() => imageWidth.value * 0.75)

const previewImage = () => {
  showImagePreview({
    images: [props.message.content],
  })
}

const playVideo = () => {
  // 创建视频元素
  const video = document.createElement('video')
  video.src = props.message.content
  video.controls = true
  video.autoplay = true
  video.preload = 'auto'
  video.playsInline = true
  video.className = 'video-fullscreen-player'

  // 加载指示器
  const loading = document.createElement('div')
  loading.textContent = '加载中...'
  loading.className = 'video-loading'
  document.body.appendChild(loading)

  // 关闭按钮
  const closeBtn = document.createElement('div')
  closeBtn.innerHTML = '✕'
  closeBtn.className = 'video-close-btn'

  // 清理函数
  const cleanup = () => {
    if (document.body.contains(video)) {
      video.pause()
      document.body.removeChild(video)
    }
    if (document.body.contains(closeBtn)) {
      document.body.removeChild(closeBtn)
    }
    if (document.body.contains(loading)) {
      document.body.removeChild(loading)
    }
  }

  // 事件监听器
  video.addEventListener('canplay', () => {
    if (document.body.contains(loading)) {
      document.body.removeChild(loading)
    }
  })

  video.addEventListener('error', (e) => {
    console.error('视频错误:', e)
    if (document.body.contains(loading)) {
      loading.textContent = '视频加载失败'
      setTimeout(cleanup, 3000)
    }
  })

  video.addEventListener('ended', cleanup)
  closeBtn.addEventListener('click', cleanup)

  // 添加到页面
  document.body.appendChild(video)
  document.body.appendChild(closeBtn)
}

const toggleVoicePlayback = async () => {
  if (!voiceAudioRef.value) return

  if (isVoicePlaying.value) {
    voiceAudioRef.value.pause()
    isVoicePlaying.value = false
  } else {
    try {
      const playPromise = voiceAudioRef.value.play()

      if (playPromise !== undefined) {
        await playPromise
        isVoicePlaying.value = true
      }
    } catch (error: any) {
      console.error('播放音频失败:', error)
      isVoicePlaying.value = false
    }
  }
}

const onVoiceEnded = () => {
  isVoicePlaying.value = false
}

const onAudioError = (event: Event) => {
  console.error('音频错误:', event)
  isVoicePlaying.value = false
}

// 长按检测
let touchTimer: ReturnType<typeof setTimeout> | null = null
const LONG_PRESS_DURATION = 500 // 500ms 触发长按

const handleTouchStart = () => {
  touchTimer = setTimeout(() => {
    handleLongPress()
  }, LONG_PRESS_DURATION)
}

const handleTouchEnd = () => {
  if (touchTimer) {
    clearTimeout(touchTimer)
    touchTimer = null
  }
}

const handleTouchCancel = () => {
  if (touchTimer) {
    clearTimeout(touchTimer)
    touchTimer = null
  }
}

const handleLongPress = () => {
  emit('longpress', props.message)
}
</script>

<style scoped>
.message-bubble {
  display: flex;
  align-items: flex-end;
  margin-bottom: 12px;
  padding: 0 12px;
  gap: 8px;
}

.message-bubble.is-sent {
  flex-direction: row-reverse;
}

.message-bubble.is-sent .bubble-container {
  align-items: flex-end;
}

.message-avatar {
  flex-shrink: 0;
}

.bubble-container {
  display: flex;
  flex-direction: column;
  max-width: 70%;
  gap: 4px;
}

.bubble-content {
  border-radius: var(--chat-radius-lg, 12px);
  padding: 10px 14px;
  word-wrap: break-word;
  word-break: break-word;
  background-color: var(--chat-received-bg, #f2f3f5);
  color: var(--chat-received-text, #323233);
}

.is-sent .bubble-content {
  background-color: var(--chat-sent-bg, #95ec69);
  color: var(--chat-sent-text, #000000);
}

.text-content {
  font-size: 15px;
  line-height: 1.5;
}

.image-content,
.video-content {
  padding: 0;
  overflow: hidden;
}

.video-thumbnail {
  position: relative;
  cursor: pointer;
}

.play-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

.duration {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background-color: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.voice-content {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 160px;
  cursor: pointer;
  user-select: none;
}

.voice-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.voice-waveform {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 20px;
}

.waveform-bar {
  width: 3px;
  height: 8px;
  background-color: currentColor;
  opacity: 0.4;
  border-radius: 2px;
  transition: all 0.3s ease;
}

.waveform-bar.active {
  animation: waveform 1.2s ease-in-out infinite;
  opacity: 0.8;
}

.waveform-bar:nth-child(1) { animation-delay: 0s; }
.waveform-bar:nth-child(2) { animation-delay: 0.1s; }
.waveform-bar:nth-child(3) { animation-delay: 0.2s; }
.waveform-bar:nth-child(4) { animation-delay: 0.3s; }
.waveform-bar:nth-child(5) { animation-delay: 0.4s; }
.waveform-bar:nth-child(6) { animation-delay: 0.5s; }
.waveform-bar:nth-child(7) { animation-delay: 0.4s; }
.waveform-bar:nth-child(8) { animation-delay: 0.3s; }
.waveform-bar:nth-child(9) { animation-delay: 0.2s; }
.waveform-bar:nth-child(10) { animation-delay: 0.1s; }

@keyframes waveform {
  0%, 100% {
    height: 8px;
  }
  50% {
    height: 20px;
  }
}

.voice-duration {
  font-size: 12px;
  opacity: 0.8;
}

.file-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-name {
  font-size: 14px;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 视频播放器覆盖层样式 */
:global(.video-fullscreen-player) {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #000;
  z-index: 9999;
  object-fit: contain;
}

:global(.video-loading) {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  font-size: 16px;
  z-index: 10001;
}

:global(.video-close-btn) {
  position: fixed;
  top: 20px;
  right: 20px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.6);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  cursor: pointer;
  z-index: 10000;
}

.bubble-footer {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 4px;
  font-size: 12px;
  color: #969799;
}

.is-sent .bubble-footer {
  justify-content: flex-end;
}

.edited-label {
  font-style: italic;
  color: #969799;
}

.message-time {
  color: #969799;
}
</style>
