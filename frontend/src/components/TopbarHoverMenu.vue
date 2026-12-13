<template>
  <div
    ref="rootRef"
    class="topbar-hover-menu"
    @pointerenter="handleTriggerEnter"
    @pointerleave="handlePointerLeave"
    @focusin="handleTriggerFocus"
    @focusout="handleFocusOut"
    @click="handleTriggerClick"
    @keydown.esc="handleEscape"
  >
    <!-- 下拉选择菜单 / 悬浮下拉菜单：文字区悬浮、箭头区点击，分别提供不同选项的菜单，始终互斥。 -->
    <div v-if="props.splitLabel" class="topbar-split-trigger" role="group" :aria-label="props.splitLabel">
      <button
        type="button"
        class="topbar-split-label"
        aria-haspopup="menu"
        :aria-expanded="props.open && splitMode === 'hover'"
        @pointerenter="openSplitHover"
        @focus="openSplitHover"
        @click="openSplitHover"
      >{{ props.splitLabel }}</button>
      <span class="topbar-trigger-divider" aria-hidden="true" />
      <button
        type="button"
        class="topbar-split-toggle"
        :aria-label="`${props.splitLabel}菜单`"
        aria-haspopup="menu"
        :aria-expanded="props.open && splitMode === 'click'"
        @click="toggleSplitClick"
      >
        <span class="topbar-trigger-chevron" :class="{ 'is-open': props.open && splitMode === 'click' }" aria-hidden="true" />
      </button>
    </div>
    <slot v-else name="trigger" :open="props.open" :activated="props.open && activated" />
    <span
      v-if="props.open"
      class="topbar-hover-menu-hit-bridge"
      :class="{ 'is-positioned': panelPositioned }"
      :style="panelStyle"
      aria-hidden="true"
    />
    <div
      v-if="props.open"
      ref="panelRef"
      class="topbar-hover-menu-panel"
      :class="{ 'is-positioned': panelPositioned }"
      :style="panelStyle"
      :data-opening-side="opensUpward ? 'top' : 'bottom'"
      role="menu"
      :aria-label="props.splitLabel ? `${props.splitLabel} · ${splitMode === 'hover' ? '悬浮菜单' : '点击菜单'}` : undefined"
      :data-split-menu="props.splitLabel ? splitMode : undefined"
      @pointerleave="handlePointerLeave"
    >
      <div ref="contentRef" class="topbar-hover-menu-panel-content">
        <template v-for="option in menuOptions" :key="String(option.key)">
          <div v-if="option.type === 'divider'" class="topbar-hover-menu-divider" role="separator" />
          <button
            v-else
            type="button"
            class="topbar-hover-menu-option"
            role="menuitem"
            @click="selectOption(String(option.key))"
          >
            <component :is="option.icon" v-if="option.icon" class="topbar-hover-menu-option-icon" aria-hidden="true" />
            <span>{{ option.label }}</span>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { placeFloatingPanel } from '@/utils/floating-placement'

export interface TopbarHoverMenuOption {
  label?: string
  key: string
  type?: string
  icon?: unknown
}

const props = withDefaults(defineProps<{
  options: TopbarHoverMenuOption[]
  open: boolean
  splitLabel?: string
  hoverOptions?: TopbarHoverMenuOption[]
}>(), {})
const emit = defineEmits<{ open: []; close: []; select: [key: string] }>()

const rootRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const panelPositioned = ref(false)
const activated = ref(false)
const opensUpward = ref(false)
let restoringFocus = false
const panelStyle = ref<Record<string, string>>({})
const splitMode = ref<'hover' | 'click' | null>(null)
const menuOptions = computed(() => props.splitLabel && splitMode.value === 'hover'
  ? props.hoverOptions ?? []
  : props.options)
let positionFrame: number | undefined

function resetPanelPosition() {
  panelPositioned.value = false
  panelStyle.value = {}
  opensUpward.value = false
}

function positionPanel() {
  const root = rootRef.value
  const panel = panelRef.value
  const content = contentRef.value
  if (!root || !panel || !content) return

  const rootRect = root.getBoundingClientRect()
  const anchor = props.splitLabel
    ? root.querySelector<HTMLElement>(splitMode.value === 'hover' ? '.topbar-split-label' : '.topbar-split-toggle') ?? root
    : root
  const anchorRect = anchor.getBoundingClientRect()
  const visual = window.visualViewport
  const left = visual?.offsetLeft ?? 0
  const top = visual?.offsetTop ?? 0
  const viewport = {
    left,
    top,
    right: left + (visual?.width ?? document.documentElement.clientWidth),
    bottom: top + (visual?.height ?? document.documentElement.clientHeight),
  }
  const gutter = 8
  const maxWidth = Math.max(0, viewport.right - viewport.left - 2 * gutter)
  // 在同一轮测量内限宽。短屏翻转按内容自然高度判断，避免按已限高的高度再次翻转。
  panel.style.setProperty('--topbar-menu-max-width', `${maxWidth}px`)
  const width = panel.getBoundingClientRect().width
  const borderHeight = panel.offsetHeight - panel.clientHeight
  const placement = placeFloatingPanel(anchorRect, viewport, width, content.scrollHeight + borderHeight, gutter)
  const bridgeTop = placement.side === 'top' ? anchorRect.top - placement.gap : anchorRect.bottom

  panelStyle.value = {
    '--topbar-menu-left': `${placement.left - rootRect.left}px`,
    '--topbar-menu-top': `${placement.top - rootRect.top}px`,
    '--topbar-menu-max-width': `${maxWidth}px`,
    '--topbar-menu-max-height': `${placement.maxHeight}px`,
    '--topbar-menu-bridge-top': `${bridgeTop - rootRect.top}px`,
    '--topbar-menu-bridge-width': `${width}px`,
  }
  if (!panelPositioned.value) opensUpward.value = placement.side === 'top'
  panelPositioned.value = true
}

function schedulePosition() {
  if (positionFrame !== undefined) window.cancelAnimationFrame(positionFrame)
  positionFrame = window.requestAnimationFrame(() => {
    positionFrame = undefined
    positionPanel()
  })
}

function handleViewportResize() {
  if (props.open) schedulePosition()
}

function openMenu() {
  emit('open')
}

function closeMenu() {
  splitMode.value = null
  activated.value = false
  emit('close')
}

function handleTriggerEnter(event: PointerEvent) {
  if (!props.splitLabel && event.pointerType !== 'touch') openMenu()
}

function handleTriggerFocus(event: FocusEvent) {
  if (!props.splitLabel && !restoringFocus && (event.target as HTMLElement).matches('button:focus-visible')) {
    openMenu()
  }
}

function handleTriggerClick(event: MouseEvent) {
  if (props.splitLabel || panelRef.value?.contains(event.target as Node)) return
  const touch = (event as PointerEvent).pointerType === 'touch'
  if (props.open && activated.value && (touch || event.detail === 0)) {
    closeMenu()
    return
  }
  activated.value = true
  openMenu()
}

function handleEscape(event: KeyboardEvent) {
  if (!props.open) return
  event.stopPropagation()
  const trigger = props.splitLabel
    ? rootRef.value?.querySelector<HTMLElement>(splitMode.value === 'click' ? '.topbar-split-toggle' : '.topbar-split-label')
    : rootRef.value?.querySelector<HTMLElement>('button')
  restoringFocus = true
  trigger?.focus({ preventScroll: true })
  restoringFocus = false
  closeMenu()
}

function openSplitHover(event?: PointerEvent | FocusEvent | MouseEvent) {
  if (restoringFocus || (event && event.type === 'pointerenter' && 'pointerType' in event && event.pointerType === 'touch')) return
  splitMode.value = 'hover'
  openMenu()
}

function toggleSplitClick() {
  if (props.open && splitMode.value === 'click') {
    closeMenu()
    return
  }
  splitMode.value = 'click'
  openMenu()
}

function handlePointerLeave(event: PointerEvent) {
  if (event.pointerType === 'touch' || splitMode.value === 'click') return
  if (event.relatedTarget instanceof Node && rootRef.value?.contains(event.relatedTarget)) return
  closeMenu()
}

function handleOutsidePointer(event: PointerEvent) {
  if (!rootRef.value?.contains(event.target as Node)) closeMenu()
}

function handleFocusOut(event: FocusEvent) {
  const nextTarget = event.relatedTarget as Node | null
  if (!nextTarget || !(event.currentTarget as HTMLElement).contains(nextTarget)) closeMenu()
}

function selectOption(key: string) {
  emit('select', key)
}

watch(() => props.open, (open) => {
  if (open) return
  splitMode.value = null
  activated.value = false
  resetPanelPosition()
})

watch([() => props.open, rootRef, panelRef], ([open, anchor, panel], _, onCleanup) => {
  if (!open || !anchor || !panel) return
  positionPanel()

  const visual = window.visualViewport
  const observer = new ResizeObserver(schedulePosition)
  observer.observe(anchor)
  observer.observe(panel)
  window.addEventListener('resize', handleViewportResize)
  window.addEventListener('scroll', handleViewportResize, { capture: true, passive: true })
  visual?.addEventListener('resize', handleViewportResize)
  visual?.addEventListener('scroll', handleViewportResize)
  document.addEventListener('pointerdown', handleOutsidePointer, true)
  onCleanup(() => {
    if (positionFrame !== undefined) window.cancelAnimationFrame(positionFrame)
    positionFrame = undefined
    observer.disconnect()
    window.removeEventListener('resize', handleViewportResize)
    window.removeEventListener('scroll', handleViewportResize, true)
    visual?.removeEventListener('resize', handleViewportResize)
    visual?.removeEventListener('scroll', handleViewportResize)
    document.removeEventListener('pointerdown', handleOutsidePointer, true)
  })
}, { flush: 'post' })

// 仅在双区切换或选项更新时重测，保持已打开的面板及其动画状态。
watch([splitMode, menuOptions], handleViewportResize, { flush: 'post' })
</script>
