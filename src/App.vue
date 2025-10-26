<template>
  <div
    id="app"
    :style="{
      width: appStore.show_width + 'px',
      marginLeft: Math.max(0, (appStore.width - appStore.show_width) / 2) + 'px'
    }"
  >
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'
import { useAppStore } from './stores/app'

const appStore = useAppStore()

const updateDimensions = () => {
  appStore.changeSize(window.innerWidth, window.innerHeight)
}

onMounted(() => {
  updateDimensions()
  window.addEventListener('resize', updateDimensions)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateDimensions)
})
</script>

<style scoped>
#app {
  min-height: 100dvh;
  background-color: var(--chat-background, #f7f8fa);
  overflow-x: hidden;
}
</style>
