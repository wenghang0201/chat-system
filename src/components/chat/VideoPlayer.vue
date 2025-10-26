<template>
  <van-popup
    v-model:show="visible"
    position="center"
    round
    :style="{ width: '90%', maxWidth: '600px', padding: '0' }"
    @closed="handleClose"
  >
    <div class="video-player">
      <div class="player-header">
        <span class="title">视频</span>
        <van-icon name="cross" size="20" @click="handleClose" />
      </div>

      <div class="player-body">
        <video
          ref="videoRef"
          :src="videoUrl"
          controls
          playsinline
          class="video-element"
          @ended="onVideoEnded"
        >
          您的浏览器不支持视频播放。
        </video>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface Props {
  show: boolean
  videoUrl: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

const visible = ref(props.show)
const videoRef = ref<HTMLVideoElement | null>(null)

watch(() => props.show, (newValue) => {
  visible.value = newValue
  if (newValue && videoRef.value) {
    // 打开模态框时开始播放
    videoRef.value.currentTime = 0
  } else if (!newValue && videoRef.value) {
    // 关闭模态框时暂停
    videoRef.value.pause()
  }
})

watch(visible, (newValue) => {
  emit('update:show', newValue)
})

const onVideoEnded = () => {
}

const handleClose = () => {
  if (videoRef.value) {
    videoRef.value.pause()
  }
  emit('update:show', false)
}
</script>

<style scoped>
.video-player {
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.player-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
}

.player-header .title {
  font-size: 16px;
  font-weight: 500;
}

.player-header .van-icon {
  color: #fff;
  cursor: pointer;
}

.player-body {
  position: relative;
  width: 100%;
  background: #000;
}

.video-element {
  width: 100%;
  height: auto;
  max-height: 70vh;
  display: block;
  outline: none;
}
</style>
