<template>
  <span class="message-status" :class="`status-${status}`">
    <van-icon v-if="status === 'sending'" name="clock-o" size="14" />
    <van-icon v-else-if="status === 'sent'" name="success" size="14" />
    <van-icon v-else-if="status === 'delivered'" name="checked" size="14" />
    <van-icon v-else-if="status === 'read'" name="checked" size="14" class="read" />
    <van-icon v-else-if="status === 'failed'" name="warning-o" size="14" color="#ee0a24" />
  </span>
</template>

<script setup lang="ts">
import type { MessageStatus } from '@/types/message'

interface Props {
  status: MessageStatus
}

defineProps<Props>()
</script>

<style scoped>
.message-status {
  display: inline-flex;
  align-items: center;
  margin-left: 4px;
  color: var(--chat-text-secondary, #969799);
}

.status-sending {
  color: var(--chat-text-secondary, #969799);
}

.status-sent {
  color: var(--chat-text-secondary, #969799);
}

.status-delivered {
  color: var(--chat-text-secondary, #969799);
}

.status-read .read {
  color: var(--chat-primary-color, #07c160);
}

.status-failed {
  color: var(--chat-error, #ee0a24);
}
</style>
