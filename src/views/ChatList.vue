<template>
  <div class="chat-list-view">
    <NavBar
      title="聊天"
      fixed
    >
      <template #right>
        <van-icon name="search" size="20" color="var(--van-text-color)" @click="showSearch = !showSearch" />
      </template>
    </NavBar>

    <van-search
      v-if="showSearch"
      v-model="searchQuery"
      placeholder="搜索..."
      @update:model-value="handleSearch"
    />

    <van-pull-refresh
      v-model="refreshing"
      @refresh="onRefresh"
      :style="{ minHeight: 'calc(100dvh - 46px)' }"
    >
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="onLoad"
      >
        <div v-if="filteredChats.length > 0">
          <ChatListItem
            v-for="chat in filteredChats"
            :key="chat.id"
            :chat="chat"
            @delete="handleDelete"
          />
        </div>

        <EmptyState
          v-else-if="!loading"
          description="暂无聊天记录"
          image="search"
        />
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { showDialog } from 'vant'
import { showNotify } from '@/utils/notify'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'
import { useMessageStore } from '@/stores/message'
import { chatService } from '@/services/chatService'
import { messageService } from '@/services/messageService'
import { initializeMockData } from '@/utils/mockData'
import NavBar from '@/components/common/NavBar.vue'
import ChatListItem from '@/components/chat/ChatListItem.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const chatStore = useChatStore()
const userStore = useUserStore()
const messageStore = useMessageStore()

const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const showSearch = ref(false)
const searchQuery = ref('')

const filteredChats = computed(() => chatStore.filteredChats)

onMounted(async () => {
  await loadChats()
})

const loadChats = async () => {
  try {
    loading.value = true

    const mockData = initializeMockData()

    userStore.loadContacts(mockData.users)

    const chats = await chatService.loadChats()
    chatStore.loadChats(chats)

    for (const chat of chats.slice(0, 5)) {
      const messages = await messageService.loadMessages(chat.id, 20)
      messageStore.loadMessages(chat.id, messages)
    }

    finished.value = true
  } catch (error) {
    showNotify({
      type: 'danger',
      message: '加载聊天记录失败',
    })
  } finally {
    loading.value = false
  }
}

const onLoad = async () => {
  finished.value = true
}

const onRefresh = async () => {
  refreshing.value = true
  await loadChats()
  refreshing.value = false
  showNotify({
    type: 'success',
    message: '刷新成功',
  })
}

const handleSearch = (value: string) => {
  chatStore.setSearchQuery(value)
}

const handleDelete = async (chatId: string) => {
  showDialog({
    title: '删除聊天',
    message: '确定要删除这个聊天吗？',
    showCancelButton: true,
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    confirmButtonColor: '#ee0a24',
  }).then(async () => {
    try {
      await chatService.deleteChat(chatId)
      chatStore.deleteChat(chatId)
      showNotify({
        type: 'success',
        message: '聊天已删除',
      })
    } catch (error) {
      showNotify({
        type: 'danger',
        message: '删除聊天失败',
      })
    }
  }).catch(() => {
    // 用户取消
  })
}
</script>

<style scoped>
.chat-list-view {
  min-height: 100dvh;
  background-color: var(--chat-background, #f7f8fa);
}
</style>
