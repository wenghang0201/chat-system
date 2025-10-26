import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@/types/user'

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User>({
    id: 'user-1',
    name: 'Me',
    avatar: 'https://i.pravatar.cc/150?img=1',
  })

  const contacts = ref<User[]>([])

  function getUserById(userId: string): User | undefined {
    if (userId === currentUser.value.id) {
      return currentUser.value
    }
    return contacts.value.find(c => c.id === userId)
  }

  function setCurrentUser(user: User) {
    currentUser.value = user
  }

  function loadContacts(users: User[]) {
    contacts.value = users.filter(u => u.id !== currentUser.value.id)
  }

  return {
    currentUser,
    contacts,
    getUserById,
    setCurrentUser,
    loadContacts,
  }
})
