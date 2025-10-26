import type { User } from '@/types/user'
import type { Chat } from '@/types/chat'
import type { Message } from '@/types/message'
import { MessageType, MessageStatus } from '@/types/message'

// 随机头像 URLs
const AVATAR_URLS = [
  'https://i.pravatar.cc/150?img=1',
  'https://i.pravatar.cc/150?img=2',
  'https://i.pravatar.cc/150?img=3',
  'https://i.pravatar.cc/150?img=4',
  'https://i.pravatar.cc/150?img=5',
  'https://i.pravatar.cc/150?img=6',
  'https://i.pravatar.cc/150?img=7',
  'https://i.pravatar.cc/150?img=8',
  'https://i.pravatar.cc/150?img=9',
  'https://i.pravatar.cc/150?img=10',
]

const NAMES = [
  '张伟',
  '王芳',
  '李强',
  '刘敏',
  '陈涛',
  '杨静',
  '赵磊',
  '黄丽',
  '周杰',
  '吴娜',
]

const SAMPLE_MESSAGES = [
  '你好，最近怎么样？',
  '昨晚的比赛你看了吗？',
  '我们约个时间喝咖啡吧',
  '听起来不错！',
  '我正在做一个新项目',
  '你什么时间方便？',
  '一会儿见！',
  '谢谢你的帮助',
  '你能把那个文件发给我吗？',
  '完美！回头聊',
]

// 生成随机用户
export function generateUser(id: string, index: number): User {
  return {
    id,
    name: NAMES[index % NAMES.length],
    avatar: AVATAR_URLS[index % AVATAR_URLS.length],
  }
}

// 生成多个用户
export function generateUsers(count: number): User[] {
  return Array.from({ length: count }, (_, i) => generateUser(`user-${i + 1}`, i))
}

// 生成随机消息
export function generateMessage(
  chatId: string,
  senderId: string,
  index: number,
  timestamp?: number
): Message {
  const types: MessageType[] = [
    MessageType.TEXT,
    MessageType.TEXT,
    MessageType.TEXT,
    MessageType.TEXT, // 更多文本消息
    MessageType.IMAGE,
    MessageType.VIDEO,
  ]

  const type = types[Math.floor(Math.random() * types.length)]

  let content = ''
  let thumbnail: string | undefined
  let duration: number | undefined

  switch (type) {
    case MessageType.TEXT:
      content = SAMPLE_MESSAGES[index % SAMPLE_MESSAGES.length]
      break
    case MessageType.IMAGE:
      content = `https://picsum.photos/400/300?random=${index}`
      thumbnail = content
      break
    case MessageType.VIDEO:
      // 使用实际可用的示例视频 URLs
      const videos = [
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      ]
      content = videos[index % videos.length]
      thumbnail = `https://picsum.photos/400/300?random=${index + 100}`
      duration = Math.floor(Math.random() * 120) + 10 // 10-130 秒
      break
    case MessageType.VOICE:
      // 使用实际可用的示例音频 URLs（MP3格式兼容性最好）
      const audios = [
        'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
      ]
      content = audios[index % audios.length]
      duration = Math.floor(Math.random() * 60) + 5 // 5-65 秒
      break
    case MessageType.FILE:
      content = `document-${index}.pdf`
      break
  }

  return {
    id: `msg-${chatId}-${index}`,
    chatId,
    senderId,
    type,
    content,
    thumbnail,
    duration,
    timestamp: timestamp || Date.now() - Math.floor(Math.random() * 86400000), // 过去一天内的随机时间
    status: MessageStatus.READ,
    isEdited: false,
  }
}

// 为聊天生成消息
export function generateMessages(chatId: string, userIds: string[], count: number): Message[] {
  return Array.from({ length: count }, (_, i) => {
    const senderId = userIds[Math.floor(Math.random() * userIds.length)]
    const timestamp = Date.now() - (count - i) * 60000 // 每条消息间隔1分钟
    return generateMessage(chatId, senderId, i, timestamp)
  })
}

// 生成随机私聊
export function generateChat(
  id: string,
  otherUser: User,
  index: number
): Chat {
  const lastMessage = generateMessage(id, otherUser.id, index)
  lastMessage.timestamp = Date.now() - Math.floor(Math.random() * 3600000)

  return {
    id,
    name: otherUser.name,
    avatar: otherUser.avatar,
    otherUserId: otherUser.id,
    lastMessage,
    unreadCount: Math.floor(Math.random() * 5),
    createdAt: Date.now() - Math.floor(Math.random() * 86400000 * 30), // 过去30天内的随机时间
    updatedAt: lastMessage.timestamp,
  }
}

// 生成多个私聊
export function generateChats(users: User[], count: number): Chat[] {
  const chats: Chat[] = []

  // 为每个用户创建一个私聊（排除当前用户）
  for (let i = 0; i < Math.min(count, users.length); i++) {
    const otherUser = users[i]
    if (otherUser.id !== 'user-1') { // 不与自己创建聊天
      chats.push(generateChat(`chat-${i + 1}`, otherUser, i))
    }
  }

  return chats
}

// 初始化模拟数据
export function initializeMockData() {
  const users = generateUsers(10)
  const chats = generateChats(users, 15)

  return {
    users,
    chats,
    currentUserId: 'user-1',
  }
}
