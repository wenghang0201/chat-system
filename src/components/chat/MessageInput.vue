<template>
  <div class="message-input">
    <van-field
      v-model="inputText"
      type="textarea"
      :autosize="{ minHeight: 40, maxHeight: 120 }"
      placeholder="输入消息..."
      :rows="1"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #button>
        <van-button
          v-if="inputText.trim()"
          type="primary"
          size="small"
          @click="handleSend"
        >
          发送
        </van-button>
        <van-button
          v-else
          icon="plus"
          type="default"
          size="small"
          color="var(--van-primary-color)"
          @click="toggleToolbar"
        />
      </template>
    </van-field>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const inputText = ref('')
const isFocused = ref(false)

const emit = defineEmits<{
  send: [text: string]
  focus: []
  blur: []
  toggleToolbar: []
}>()

const handleSend = () => {
  const text = inputText.value.trim()
  if (text) {
    emit('send', text)
    inputText.value = ''
  }
}

const handleFocus = () => {
  isFocused.value = true
  emit('focus')
}

const handleBlur = () => {
  isFocused.value = false
  emit('blur')
}

const toggleToolbar = () => {
  emit('toggleToolbar')
}

// 暴露方法给父组件
defineExpose({
  clear: () => {
    inputText.value = ''
  },
  setText: (text: string) => {
    inputText.value = text
  },
})
</script>

<style scoped>
.message-input {
  background-color: #fff;
  border-top: 1px solid #ebedf0;
  padding: 8px;
}

.message-input :deep(.van-field__control) {
  font-size: 15px;
}

.message-input :deep(.van-button) {
  margin-left: 8px;
}
</style>
