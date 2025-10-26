<template>
  <van-popup
    v-model:show="visible"
    position="bottom"
    round
    :style="{ padding: '24px' }"
    @closed="handleClose"
  >
    <div class="voice-recorder">
      <div class="recorder-header">
        <span class="title">{{ isRecording ? '录音中...' : '语音消息' }}</span>
        <van-icon name="cross" size="20" @click="handleClose" />
      </div>

      <div class="recorder-body">
        <div class="timer">{{ formattedTime }}</div>

        <div class="waveform">
          <van-icon
            v-for="i in 5"
            :key="i"
            name="volume-o"
            :size="isRecording ? 24 : 16"
            :color="isRecording ? 'var(--van-primary-color)' : '#969799'"
            :class="{ pulse: isRecording }"
          />
        </div>

        <!-- 音频播放器 -->
        <audio
          v-if="audioUrl"
          ref="audioRef"
          :src="audioUrl"
          @ended="onPlaybackEnded"
          @error="onAudioError"
          playsinline
          webkit-playsinline
          x-webkit-airplay="allow"
          style="display: none;"
        />

        <div class="controls">
          <van-button
            v-if="!isRecording && !audioUrl"
            round
            type="primary"
            size="large"
            icon="play-circle"
            @click="startRecording"
          >
            开始录音
          </van-button>

          <van-button
            v-if="isRecording"
            round
            type="danger"
            size="large"
            icon="stop-circle"
            @click="stopRecording"
          >
            停止
          </van-button>

          <template v-if="audioUrl && !isRecording">
            <van-button
              round
              size="large"
              :icon="isPlaying ? 'pause-circle' : 'play-circle'"
              @click="togglePlayback"
            >
              {{ isPlaying ? '暂停' : '试听' }}
            </van-button>
            <van-button
              round
              size="large"
              icon="replay"
              @click="reset"
            >
              重录
            </van-button>
            <van-button
              round
              type="primary"
              size="large"
              icon="success"
              @click="sendVoice"
            >
              发送
            </van-button>
          </template>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'

interface Props {
  show: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:show': [value: boolean]
  'voice-recorded': [audioBlob: Blob, duration: number]
}>()

const visible = ref(props.show)
const isRecording = ref(false)
const isPlaying = ref(false)
const audioUrl = ref('')
const audioBlob = ref<Blob | null>(null)
const duration = ref(0)
const timer = ref<number | null>(null)
const mediaRecorder = ref<MediaRecorder | null>(null)
const audioChunks = ref<Blob[]>([])
const startTime = ref(0)
const audioRef = ref<HTMLAudioElement | null>(null)

watch(() => props.show, (newValue) => {
  visible.value = newValue
  if (!newValue) {
    reset()
  }
})

watch(visible, (newValue) => {
  emit('update:show', newValue)
})

const formattedTime = computed(() => {
  const mins = Math.floor(duration.value / 60)
  const secs = duration.value % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

    // 尝试使用兼容性最好的音频格式
    let mimeType = 'audio/webm'
    const supportedTypes = [
      'audio/mp4',
      'audio/mpeg',
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
    ]

    for (const type of supportedTypes) {
      if (MediaRecorder.isTypeSupported(type)) {
        mimeType = type
        break
      }
    }

    mediaRecorder.value = new MediaRecorder(stream, { mimeType })
    audioChunks.value = []

    mediaRecorder.value.ondataavailable = (event) => {
      audioChunks.value.push(event.data)
    }

    mediaRecorder.value.onstop = async () => {
      audioBlob.value = new Blob(audioChunks.value, { type: mimeType })

      // 使用 FileReader 转换为 data URL 以支持范围请求
      const reader = new FileReader()
      reader.onloadend = () => {
        audioUrl.value = reader.result as string
      }
      reader.readAsDataURL(audioBlob.value)

      // 停止媒体流
      stream.getTracks().forEach(track => track.stop())
    }

    mediaRecorder.value.start()
    isRecording.value = true
    startTime.value = Date.now()
    duration.value = 0

    // 开始计时器
    timer.value = window.setInterval(() => {
      duration.value = Math.floor((Date.now() - startTime.value) / 1000)

      // 5分钟后自动停止
      if (duration.value >= 300) {
        stopRecording()
      }
    }, 1000)

  } catch (error) {
    console.error('无法访问麦克风:', error)
    emit('update:show', false)
  }
}

const stopRecording = () => {
  if (mediaRecorder.value && isRecording.value) {
    mediaRecorder.value.stop()
    isRecording.value = false

    if (timer.value) {
      clearInterval(timer.value)
      timer.value = null
    }
  }
}

const togglePlayback = async () => {
  if (!audioRef.value) return

  if (isPlaying.value) {
    audioRef.value.pause()
    isPlaying.value = false
  } else {
    try {
      const playPromise = audioRef.value.play()

      if (playPromise !== undefined) {
        await playPromise
        isPlaying.value = true
      }
    } catch (error: any) {
      console.error('播放音频失败:', error)
      isPlaying.value = false
    }
  }
}

const onPlaybackEnded = () => {
  isPlaying.value = false
}

const onAudioError = (event: Event) => {
  console.error('音频错误:', event)
  isPlaying.value = false
}

const reset = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }

  if (audioRef.value) {
    audioRef.value.pause()
    audioRef.value.currentTime = 0
  }

  isRecording.value = false
  isPlaying.value = false
  audioUrl.value = ''
  audioBlob.value = null
  duration.value = 0
  audioChunks.value = []
}

const sendVoice = () => {
  if (audioBlob.value) {
    emit('voice-recorded', audioBlob.value, duration.value)
    handleClose()
  }
}

const handleClose = () => {
  reset()
  emit('update:show', false)
}

onBeforeUnmount(() => {
  reset()
})
</script>

<style scoped>
.voice-recorder {
  min-height: 300px;
}

.recorder-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.recorder-header .title {
  font-size: 18px;
  font-weight: 500;
}

.recorder-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.timer {
  font-size: 48px;
  font-weight: 600;
  color: var(--van-primary-color);
  font-variant-numeric: tabular-nums;
}

.waveform {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 40px;
}

.waveform .pulse {
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.2);
    opacity: 0.7;
  }
}

.controls {
  display: flex;
  gap: 12px;
  width: 100%;
}

.controls .van-button {
  flex: 1;
}
</style>
