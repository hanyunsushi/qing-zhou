<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef, useId, watch } from 'vue'
import { useRoute } from 'vue-router'
import FloatingPanel from './FloatingPanel.vue'

// 提示信息：表格和卡片共用一个文本浮层，保留原有截断布局与拖动命中区域。
const anchor = shallowRef<HTMLElement | null>(null)
const panel = ref<InstanceType<typeof FloatingPanel> | null>(null)
const text = ref('')
const id = 'qz-hint-' + useId()
let timer: number | undefined
const observer = new MutationObserver(() => {
  text.value = anchor.value?.dataset.qzHint || ''
  if (!text.value) close()
})
function close() {
  window.clearTimeout(timer)
  observer.disconnect()
  if (anchor.value?.getAttribute('aria-describedby') === id) anchor.value.removeAttribute('aria-describedby')
  anchor.value = null
}
function enter(event: PointerEvent | FocusEvent) {
  if (!(event.target instanceof Element)) return
  if ('pointerType' in event && event.pointerType === 'touch') return
  if (panel.value?.contains(event.target)) { window.clearTimeout(timer); return }
  const el = event.target.closest<HTMLElement>('[data-qz-hint]')
  if (el && el === anchor.value) { window.clearTimeout(timer); return }
  if (!el?.dataset.qzHint || el.closest('[aria-expanded="true"][aria-haspopup]')) return
  if (event.type === 'focusin' && !el.matches(':focus-visible')) return
  close()
  timer = window.setTimeout(() => {
    if (!el.isConnected || !el.dataset.qzHint) return
    anchor.value = el
    text.value = el.dataset.qzHint
    if (!el.hasAttribute('aria-describedby')) el.setAttribute('aria-describedby', id)
    observer.observe(el, { attributes: true, attributeFilter: ['data-qz-hint'] })
  }, event.type === 'focusin' ? 0 : 260)
}
function leave(event: PointerEvent | FocusEvent) {
  if (!(event.target instanceof Element)) return
  const from = event.target.closest('[data-qz-hint]')
  if (!from && !panel.value?.contains(event.target)) return
  const to = event.relatedTarget as Node | null
  if (to instanceof Node && (from?.contains(to) || anchor.value?.contains(to) || panel.value?.contains(to))) return
  window.clearTimeout(timer)
  timer = window.setTimeout(close, 90)
}
function key(event: KeyboardEvent) {
  if (event.key === 'Escape' && anchor.value) event.stopPropagation()
  close()
}
const listeners = new AbortController()
onMounted(() => {
  const opts = { capture: true, signal: listeners.signal }
  document.addEventListener('pointerover', enter, opts)
  document.addEventListener('pointerout', leave, opts)
  document.addEventListener('focusin', enter, opts)
  document.addEventListener('focusout', leave, opts)
  document.addEventListener('keydown', key, opts)
  document.addEventListener('pointerdown', close, opts)
})
const route = useRoute()
watch(() => route.fullPath, close)
onUnmounted(() => { listeners.abort(); close() })
</script>

<template>
  <!-- 提示信息：仅展示文本，不渲染业务 HTML。 -->
  <FloatingPanel ref="panel" :id="id" :anchor="anchor" :owner="anchor" :open="!!anchor" kind="tooltip" role="tooltip"
    bridge @dismiss="close" @escape="close">{{ text }}</FloatingPanel>
</template>
