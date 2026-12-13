import type { ObjectDirective } from 'vue'

// 路由切换组件：各实例独立测量，不扫描宿主页面或其他应用的单选组。
const dispose = new WeakMap<HTMLElement, () => void>()
export const vRouteIndicator: ObjectDirective<HTMLElement> = {
  mounted(root) {
    let frame = 0
    let hovered: HTMLElement | null = null
    function measure() {
      frame = 0
      const selected = root.querySelector<HTMLElement>('.n-radio-button--checked')
      const focused = root.querySelector<HTMLElement>('.n-radio-button:focus-visible')
      const button = (hovered && root.contains(hovered) ? hovered : null) ?? focused ?? selected
      if (!button) {
        root.style.removeProperty('--route-indicator-w')
        return
      }
      const box = button.getBoundingClientRect()
      const left = box.left - root.getBoundingClientRect().left + root.scrollLeft
      root.style.setProperty('--route-indicator-x', left + 'px')
      root.style.setProperty('--route-indicator-w', box.width + 'px')
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    function hover(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      hovered = event.target instanceof Element ? event.target.closest<HTMLElement>('.n-radio-button') : null
      schedule()
    }
    function leave() {
      hovered = null
      schedule()
    }
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    for (const button of root.querySelectorAll('.n-radio-button')) resize.observe(button)
    const changes = new MutationObserver(schedule)
    changes.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
    root.addEventListener('pointerover', hover)
    root.addEventListener('pointerleave', leave)
    root.addEventListener('focusin', schedule)
    root.addEventListener('focusout', schedule)
    measure()
    dispose.set(root, () => {
      changes.disconnect()
      resize.disconnect()
      if (frame) cancelAnimationFrame(frame)
      root.removeEventListener('pointerover', hover)
      root.removeEventListener('pointerleave', leave)
      root.removeEventListener('focusin', schedule)
      root.removeEventListener('focusout', schedule)
    })
  },
  beforeUnmount(root) {
    dispose.get(root)?.()
    dispose.delete(root)
  },
}
