import { ref } from 'vue'

export interface GestureThresholds {
  lockHintThreshold?: number
  cancelHintThreshold?: number
  lockThreshold?: number
}

export function useGestureTracking(thresholds?: GestureThresholds) {
  const startY = ref(0)
  const startX = ref(0)
  const showLockHint = ref(false)
  const showCancelHint = ref(false)

  const defaultThresholds = {
    lockHintThreshold: 50,
    cancelHintThreshold: 50,
    lockThreshold: 100,
  }

  const config = { ...defaultThresholds, ...thresholds }

  const startTracking = (event: TouchEvent | MouseEvent) => {
    if ('touches' in event) {
      startY.value = event.touches[0].clientY
      startX.value = event.touches[0].clientX
    } else {
      startY.value = event.clientY
      startX.value = event.clientX
    }

    // 重置提示
    showLockHint.value = false
    showCancelHint.value = false
  }

  const handleMove = (event: TouchEvent | MouseEvent): { shouldLock: boolean } => {
    const currentY = 'touches' in event ? event.touches[0].clientY : event.clientY
    const currentX = 'touches' in event ? event.touches[0].clientX : event.clientX

    const deltaY = startY.value - currentY
    const deltaX = startX.value - currentX

    showLockHint.value = deltaY > config.lockHintThreshold
    showCancelHint.value = deltaX > config.cancelHintThreshold

    return {
      shouldLock: deltaY > config.lockThreshold,
    }
  }

  const reset = () => {
    startY.value = 0
    startX.value = 0
    showLockHint.value = false
    showCancelHint.value = false
  }

  return {
    startY,
    startX,
    showLockHint,
    showCancelHint,
    startTracking,
    handleMove,
    reset,
  }
}
