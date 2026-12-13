<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { NButton } from 'naive-ui'
import FloatingPanel from './FloatingPanel.vue'
import OptionRows from './OptionRows.vue'

type Option = { value: T; label: string; disabled?: boolean; danger?: boolean; group?: string }
type Group = { type: 'group'; label: string; children: Option[] }
const props = withDefaults(defineProps<{
  options: readonly (Option | Group)[]; placeholder?: string; size?: 'small' | 'medium'
  disabled?: boolean; clearable?: boolean; multiple?: boolean; maxTagCount?: number
  filterable?: boolean; remote?: boolean; loading?: boolean; clearFilterAfterSelect?: boolean
  action?: string; ariaLabel?: string; suggest?: boolean; wide?: boolean
}>(), { placeholder: '请选择', clearFilterAfterSelect: true })
const value = defineModel<T | T[] | null>('value')
const emit = defineEmits<{ search: [query: string]; pick: [key: T] }>()
const id = 'qz-select-' + useId()
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const panel = ref<InstanceType<typeof FloatingPanel> | null>(null)
const rows = ref<{ reveal: (index: number) => void } | null>(null)
const open = ref(false), active = ref(-1), query = ref('')
const editable = computed(() => props.filterable || props.suggest)
const label = computed(() => props.ariaLabel || props.action || props.placeholder)
const selected = computed<T[]>(() => value.value == null ? [] : Array.isArray(value.value) ? value.value : [value.value])
const chosen = computed(() => new Set(selected.value))
// 固定落地保留按服务器分组，组名跟随首行，不成为可选择的值。
const options = computed(() => props.options.flatMap(o => 'children' in o
  ? o.children.map(child => ({ ...child, group: o.label })) : [o]))
const labels = computed(() => new Map(options.value.map(o => [o.value, o.label])))
const tags = computed(() => {
  return selected.value.slice(0, props.maxTagCount).map(key => ({ key, text: labels.value.get(key) ?? String(key) }))
})
const items = computed(() => {
  const term = query.value.trim().toLowerCase()
  // 顶栏搜索由路由处理；用户组远程结果与旧成员合并后仍需过滤。
  if (!term || props.suggest) return options.value
  return options.value.filter(o => String(o.label).toLowerCase().includes(term))
})
const activeId = computed(() => open.value && active.value >= 0 ? id + '-' + active.value : undefined)
function resetActive(reverse = false) {
  const current = items.value.findIndex(o => chosen.value.has(o.value) && !o.disabled)
  active.value = current >= 0 ? current : reverse
    ? items.value.map(o => !o.disabled).lastIndexOf(true) : items.value.findIndex(o => !o.disabled)
}
function show(reverse = false) {
  if (props.disabled || (props.action && props.loading) || open.value || (props.suggest && !query.value.trim())) return
  // WebKit 鼠标点击按钮后焦点可能仍在对话框。先让选框接管方向键和 Escape。
  if (!editable.value) focusTrigger()
  resetActive(reverse)
  open.value = true
}
function close() {
  open.value = false
  if (!props.suggest) query.value = ''
}
function onInput(event: Event) {
  if (!(event as InputEvent).isComposing) filter((event.target as HTMLInputElement).value)
}
function filter(text: string) {
  query.value = text
  if (props.remote || props.suggest) emit('search', text)
  if (props.suggest && !text.trim()) close()
  else show()
}
function clickField() {
  if (!editable.value || props.disabled) return
  input.value?.focus()
  show()
}
function focusTrigger() {
  root.value?.querySelector<HTMLElement>('input,.kf-select-trigger,.n-button')?.focus({ preventScroll: true })
}
function choose(option: Option) {
  if (props.disabled || option.disabled || (props.action && props.loading)) return
  if (props.multiple) {
    value.value = chosen.value.has(option.value)
      ? selected.value.filter(v => v !== option.value) : [...selected.value, option.value]
    if (props.clearFilterAfterSelect) filter('')
    focusTrigger()
    return
  }
  close()
  focusTrigger()
  if (props.suggest) filter('')
  if (!props.suggest && !props.action) value.value = option.value
  emit('pick', option.value)
}
function clear() {
  value.value = props.multiple ? [] : null
  close()
  focusTrigger()
}
function focusOut(event: FocusEvent) {
  const to = event.relatedTarget as Node | null
  if (!root.value?.contains(to) && !panel.value?.contains(to)) close()
}
function keydown(event: KeyboardEvent) {
  if (event.isComposing || props.disabled) return
  const key = event.key
  if (key === 'Escape' && open.value) {
    event.preventDefault()
    event.stopPropagation()
    close()
    focusTrigger()
  } else if (key === 'Tab') close()
  else if (key === 'ArrowDown' || key === 'ArrowUp' || (!editable.value && (key === 'Home' || key === 'End'))) {
    event.preventDefault()
    const reverse = key === 'ArrowUp' || key === 'End'
    if (!open.value) {
      show(reverse)
      if (!open.value || key === 'ArrowDown' || key === 'ArrowUp') return
    }
    const step = reverse ? -1 : 1
    let i = key === 'Home' ? 0 : key === 'End' ? items.value.length - 1 : active.value + step
    while (items.value[i]?.disabled) i += step
    if (items.value[i]) active.value = i
  } else if (key === 'Enter' || (!editable.value && key === ' ')) {
    event.preventDefault()
    if (!open.value) show()
    else if (items.value[active.value]) choose(items.value[active.value])
  } else if (key === 'Backspace' && props.multiple && editable.value && !query.value && selected.value.length) {
    value.value = selected.value.slice(0, -1)
  }
}
watch(() => props.disabled, disabled => { if (disabled) close() })
watch(items, (next, prev) => {
  if (!open.value) return
  if (next.length !== prev.length || next.some((o, i) => o.value !== prev[i]?.value || o.disabled !== prev[i]?.disabled)) resetActive()
})
watch([open, active, query], async () => {
  if (!open.value || active.value < 0) return
  await nextTick()
  rows.value?.reveal(active.value)
  panel.value?.reveal(id + '-' + active.value)
})
</script>

<template>
  <!-- 下拉选择菜单：表单、操作与搜索保留各自的触发器和原始值。 -->
  <div ref="root" class="kf-menu-select" :class="{ small: size === 'small', 'is-action': action, 'is-search': suggest }"
    @focusout="focusOut" @keydown.esc="keydown">
    <n-button v-if="action" size="tiny" quaternary :loading="loading" :disabled="disabled"
      :aria-label="label" aria-haspopup="menu" :aria-activedescendant="activeId" :aria-expanded="open" :aria-controls="open ? id : undefined"
      @keydown="keydown" @click="open ? close() : show()">{{ action }}</n-button>
    <div v-else class="kf-select-field" :class="{ 'is-disabled': disabled }"
      @click="clickField">
      <template v-if="multiple">
        <button v-for="tag in tags" :key="tag.key" type="button" class="kf-tag" :disabled="disabled"
          :aria-label="'移除 ' + tag.text" @mousedown.prevent @click.stop="choose({ value: tag.key, label: tag.text })">
          <span>{{ tag.text }}</span> ×
        </button>
        <span v-if="selected.length > tags.length">+{{ selected.length - tags.length }}</span>
      </template>
      <input v-if="editable" ref="input" v-model="query" type="text" role="combobox" autocomplete="off"
        aria-autocomplete="list" :aria-label="label" :aria-expanded="open" :aria-controls="open ? id : undefined"
        :aria-activedescendant="activeId" :disabled="disabled" :placeholder="multiple && selected.length ? '' : tags[0]?.text ?? placeholder"
        :class="{ 'has-value': !multiple && selected.length }" @input="onInput"
        @keydown="keydown" @focus="suggest && show()" />
      <button v-else class="kf-select-trigger" type="button" role="combobox" :disabled="disabled" :aria-label="label"
        :aria-expanded="open" :aria-controls="open ? id : undefined" :aria-activedescendant="activeId"
        @keydown="keydown" @click="open ? close() : show()">
        <span :class="{ placeholder: !selected.length }">{{ multiple && selected.length ? '' : tags[0]?.text ?? placeholder }}</span>
      </button>
      <button v-if="clearable && selected.length" type="button" class="kf-clear" aria-label="清除选择"
        :disabled="disabled" @mousedown.prevent @click.stop="clear">×</button>
      <span v-else-if="!suggest" class="kf-chevron" aria-hidden="true" />
    </div>
    <FloatingPanel :id="id" ref="panel" :anchor="root" :owner="root" :open="open" :match-width="!action"
      :role="action ? 'menu' : 'listbox'" :multi="multiple" :label="label" @dismiss="close" @escape="close">
      <span v-if="loading || !items.length" role="status" class="kf-empty">{{ loading ? '加载中…' : '无结果' }}</span>
      <OptionRows ref="rows" :items="items" v-slot="{ item, index }">
        <div class="kf-option-row">
          <div v-if="item.group && item.group !== items[index - 1]?.group" class="kf-group">{{ item.group }}</div>
          <button :id="id + '-' + index" type="button" class="topbar-hover-menu-option kf-field-option" tabindex="-1"
            :class="{ danger: item.danger, wide, multiple }" :role="action ? 'menuitem' : 'option'" :disabled="item.disabled"
            :aria-selected="action ? undefined : chosen.has(item.value)" :data-active="index === active || undefined"
            @mousedown.prevent @click.stop="choose(item)"><span>{{ item.label }}</span></button>
        </div>
      </OptionRows>
    </FloatingPanel>
  </div>
</template>

<style scoped>
/* 表单选择框：触发器保持中性描边，满行标签换行，清除按钮独立可达。 */
.kf-menu-select { min-width: 0; width: 100%; max-width: 100%; }
.is-action { width: auto; display: inline-flex; }
.kf-select-field {
  box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 4px;
  min-height: 34px; padding: 2px 32px 2px 12px; position: relative; border-radius: 18px;
  border: 1px solid var(--field-border, #d1cfc5); background: var(--card); color: var(--text);
  font: 400 14px/20px var(--ff-body); cursor: pointer;
}
.small .kf-select-field { min-height: 28px; font-size: 13px; }
.kf-select-field :is(button, input) {
  background: transparent; color: inherit; padding: 0; border: 0; font: inherit;
  text-align: start; min-width: 0; cursor: inherit;
}
.kf-select-trigger, .kf-select-field input { flex: 1 1 32px; align-self: stretch; width: 0; }
.kf-select-trigger::after { content: ''; position: absolute; inset: 0; }
.kf-select-field input { cursor: text; }
.kf-select-field :is(input, .kf-select-trigger):focus { outline: none; }
.kf-select-field:has(:focus-visible) { outline: 2px solid var(--control-ink); outline-offset: 2px; }
.kf-select-field.is-disabled, .kf-field-option:disabled { opacity: .5; cursor: not-allowed; }
.kf-select-field span { display: block; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.kf-select-field .kf-tag { max-width: 100%; position: relative; z-index: 1; display: flex; gap: 5px; padding: 1px 8px; background: var(--card-hover); border-radius: 12px; }
.placeholder, .kf-select-field input::placeholder, .kf-empty { color: var(--text-3); }
.kf-select-field input.has-value::placeholder { color: var(--text); opacity: 1; }
.kf-chevron { pointer-events: none; width: 7px; height: 7px; position: absolute; right: 14px; border: solid var(--text-3); border-width: 0 1px 1px 0; transform: translateY(-2px) rotate(45deg); }
.kf-select-field .kf-clear { position: absolute; inset: 0 0 0 auto; width: 32px; text-align: center; font-size: 17px; }
.is-search .kf-select-field { min-height: 36px; padding-inline: 39px 68px; border-radius: var(--r);
  transition: color .25s var(--ease-standard), background-color .25s var(--ease-standard), border-color .25s var(--ease-standard), box-shadow .25s var(--ease-standard);
}
/* 下拉选择菜单：灰底指示键盘位置，勾选独立于悬停。危险操作保留红色分隔。 */
.kf-group { color: var(--text-3); font-size: 12px; padding: 6px 12px; }
.kf-field-option { justify-content: flex-start; text-align: start; white-space: normal; overflow-wrap: anywhere; }
.kf-field-option > span { max-width: 376px; min-width: 0; }
.kf-field-option.wide > span { max-width: 596px; }
.kf-field-option.multiple[aria-selected=true]::after { content: '✓'; margin-left: auto; }
.kf-field-option[aria-selected=true], .kf-field-option[data-active] { background: var(--card-hover); }
.kf-menu-select:has(.kf-field-option:hover) .kf-field-option:not(:hover, [aria-selected=true]) { background: transparent; }
.kf-field-option.danger { color: var(--danger); position: relative; margin-top: 6px; }
.kf-field-option.danger::before { content: ''; position: absolute; inset: -4px 0 auto; height: 1px; background: var(--border); }
.kf-field-option:disabled:hover { background: transparent; }
.kf-empty { color: var(--text-3); padding: 8px 12px; }
@media (pointer: coarse) {
  .kf-menu-select .kf-select-field, .kf-field-option { min-height: 44px; }
  .kf-select-field input { font-size: 16px; }
}
</style>
