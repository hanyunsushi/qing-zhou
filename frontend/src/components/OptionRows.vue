<script setup lang="ts" generic="T extends { value: string | number }">
import { ref } from 'vue'
import { NVirtualList } from 'naive-ui'

defineProps<{ items: T[] }>()
const list = ref<InstanceType<typeof NVirtualList> | null>(null)
defineExpose({ reveal(index: number) { list.value?.scrollTo({ index }) } })
</script>

<template>
  <!-- 下拉选择菜单：大列表只渲染可见行，长名称按实际换行高度定位。 -->
  <NVirtualList v-if="items.length > 120" ref="list" class="kf-long-list" :items="items"
    :item-size="40" item-resizable key-field="value">
    <template #default="{ index }"><slot :item="items[index]" :index="index" /></template>
  </NVirtualList>
  <template v-else>
    <slot v-for="(item, index) in items" :key="item.value" :item="item" :index="index" />
  </template>
</template>

<style scoped>
/* 下拉选择菜单：内部单独滚动，预留外层边框和上下内边距。 */
.kf-long-list {
  width: min(480px, 100%); min-width: min(300px, calc(100vw - 42px));
  height: min(360px, calc(var(--kf-panel-max-height, 386px) - 26px));
  overscroll-behavior: contain;
}
</style>
