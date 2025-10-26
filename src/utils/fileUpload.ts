/**
 * Create a file input element and trigger file selection
 */
export function selectFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => {
      const file = input.files?.[0]
      resolve(file || null)
    }
    input.oncancel = () => resolve(null)
    input.click()
  })
}

/**
 * Select an image file
 */
export async function selectImage(): Promise<File | null> {
  return selectFile('image/*')
}

/**
 * Select a video file
 */
export async function selectVideo(): Promise<File | null> {
  return selectFile('video/*')
}

/**
 * Select any file
 */
export async function selectAnyFile(): Promise<File | null> {
  return selectFile('*/*')
}

/**
 * Convert File to data URL for preview
 */
export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Create a thumbnail from video file
 */
export function createVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      video.currentTime = 1 // Capture frame at 1 second
    }
    video.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(video, 0, 0)
        resolve(canvas.toDataURL('image/jpeg'))
      } else {
        reject(new Error('Failed to get canvas context'))
      }
    }
    video.onerror = reject
    video.src = URL.createObjectURL(file)
  })
}

/**
 * Format file size to human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

/**
 * Validate image file
 */
export function isValidImage(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  const maxSize = 10 * 1024 * 1024 // 10MB

  return validTypes.includes(file.type) && file.size <= maxSize
}

/**
 * Validate video file
 */
export function isValidVideo(file: File): boolean {
  const validTypes = ['video/mp4', 'video/webm', 'video/ogg']
  const maxSize = 50 * 1024 * 1024 // 50MB

  return validTypes.includes(file.type) && file.size <= maxSize
}
