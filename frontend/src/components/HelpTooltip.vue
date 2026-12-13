<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import FloatingPanel from './FloatingPanel.vue'

const props = defineProps<{ disabled?: boolean; focusable?: boolean }>()
const id = useId()
const anchor = ref<HTMLElement | null>(null)
const hover = ref(false), focused = ref(false)
const open = computed(() => !props.disabled && (hover.value || focused.value))
function close() { hover.value = focused.value = false }
</script>

<template>
  <!-- 提示信息：非交互标签和禁用按钮由外层提供键盘焦点。 -->
  <span ref="anchor" class="kf-help" :tabindex="focusable ? 0 : undefined" :aria-describedby="open ? id : undefined"
    @pointerenter="hover = true" @pointerleave="hover = false" @focusin="focused = true" @focusout="focused = false"
    @keydown.esc="open && ($event.stopPropagation(), close())">
    <slot name="trigger" />
    <FloatingPanel :id="id" :anchor="anchor" :owner="anchor" :open="open" kind="tooltip" role="tooltip" bridge
      @dismiss="close" @escape="close"><slot /></FloatingPanel>
  </span>
</template>

<style scoped>
/* 提示信息：不改变原操作行高度。 */
.kf-help { display: inline-flex; align-items: center; max-width: 100%; }
.kf-help:focus-visible { outline: 2px solid var(--control-ink); outline-offset: 2px; }
</style>
