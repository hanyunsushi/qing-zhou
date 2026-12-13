import { onMounted, onBeforeUnmount, ref, type InjectionKey } from 'vue'
import { shellVisualViewport } from '@/utils/shell-viewport'

export const shellViewportKey: InjectionKey<ReturnType<typeof useShellViewport>> = Symbol('qingzhou-viewport')

// 顶栏 / 侧边栏：独立站与传送到 body 的抽屉共用可视边界。嵌入版只观察断点，根坐标归宿主。
export function useShellViewport(embedded: boolean) {
  const mobile = window.matchMedia('(max-width: 768px)')
  const touch = window.matchMedia('(pointer: coarse) and (hover: none)')
  const installed = window.matchMedia('(display-mode: standalone)')
  const legacy = (navigator as Navigator & { standalone?: boolean }).standalone === true
  const isMobile = ref(mobile.matches)
  const touchDesktop = ref(false)
  const touchStandalone = ref(false)
  const drawerShow = ref(false)
  const root = document.documentElement
  const viewport = window.visualViewport
  const keys = ['--shell-visual-top', '--shell-visual-height', '--shell-visual-bottom-gap']
  let frame = 0, lastWidth = 0, ownsClass = false

  function clearViewport() {
    for (const key of keys) root.style.removeProperty(key)
  }
  function sync() {
    frame = 0
    isMobile.value = mobile.matches
    if (!mobile.matches) drawerShow.value = false
    if (embedded) return
    const standalone = installed.matches || legacy
    if (standalone && !root.classList.contains('standalone-web-app')) {
      root.classList.add('standalone-web-app')
      ownsClass = true
    } else if (!standalone && ownsClass) {
      root.classList.remove('standalone-web-app')
      ownsClass = false
    }
    touchStandalone.value = standalone && (navigator.maxTouchPoints > 0 || legacy)
    touchDesktop.value = !mobile.matches && (touch.matches || touchStandalone.value)
    if (!touchStandalone.value || !viewport) {
      if (lastWidth) clearViewport()
      lastWidth = 0
      return
    }
    const width = root.clientWidth
    const bounds = shellVisualViewport(viewport, width, root.clientHeight)
    // WebKit 转向时可能先发旧方向尺寸，缩放过程中不把放大后的值写回布局。
    if (!bounds && width !== lastWidth) clearViewport()
    lastWidth = width
    if (!bounds) return
    const values = [bounds.top, bounds.height, bounds.bottomGap]
    keys.forEach((key, i) => {
      const value = values[i] + 'px'
      if (root.style.getPropertyValue(key) !== value) root.style.setProperty(key, value)
    })
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync)
  }
  function scheduleVisualChange() {
    if (touchStandalone.value) schedule()
  }
  const events: [EventTarget, string][] = [[mobile, 'change'], [window, 'resize']]
  if (!embedded) {
    events.push([touch, 'change'], [installed, 'change'], [window, 'orientationchange'], [window, 'pageshow'])
  }
  onMounted(() => {
    sync()
    if (!embedded) {
      viewport?.addEventListener('scroll', scheduleVisualChange)
      viewport?.addEventListener('resize', scheduleVisualChange)
    }
    for (const [target, name] of events) target.addEventListener?.(name, schedule, { passive: true })
  })
  onBeforeUnmount(() => {
    if (frame) cancelAnimationFrame(frame)
    viewport?.removeEventListener('scroll', scheduleVisualChange)
    viewport?.removeEventListener('resize', scheduleVisualChange)
    for (const [target, name] of events) target.removeEventListener?.(name, schedule)
    if (lastWidth) clearViewport()
    if (ownsClass) root.classList.remove('standalone-web-app')
  })
  return { isMobile, touchDesktop, touchStandalone, drawerShow }
}
