<template>
  <div>
    <!-- 普通按钮 / 组件绘制动画：六点融合滤镜不参与命中或页面布局。 -->
    <svg class="package-drag-filter" aria-hidden="true" focusable="false"><defs>
      <filter :id="dragMergeId" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation=".65" result="blur" />
        <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="merged" />
        <feComposite in="SourceGraphic" in2="merged" operator="atop" />
      </filter>
    </defs></svg>
    <div class="page-head">
      <div><h2 class="page-title">套餐管理</h2><p class="page-sub">商品规格、时长阶梯、库存、权限与上下架状态</p></div>
      <div class="page-actions">
        <!-- 高亮弧边按钮：统一实心黑底、悬浮/聚焦/按下提亮；原风险文案、确认和请求状态由业务控制。 -->
        <n-button type="primary" class="highlight-arc-button" :loading="syncing" @click="forceSyncPackages">强制推送</n-button>
        <!-- 强调按钮：页面级主操作统一复用强调按钮合同。 -->
        <n-button type="primary" class="action-button action-button--emphasis action-button--emphasis-black" @click="openForm()">创建套餐</n-button>
      </div>
    </div>
    <div class="resource-overview">
      <div class="resource-metric package-summary-card"><b>{{ packages.length }}</b><span>全部套餐</span></div>
      <div class="resource-metric package-summary-card success"><b>{{ packages.filter(p => p.enabled !== false).length }}</b><span>正在上架</span></div>
      <div class="resource-metric package-summary-card"><b>{{ packages.filter(p => p.type === 'plan').length }}</b><span>订阅计划</span></div>
      <div class="resource-metric package-summary-card"><b>{{ packages.filter(p => p.type === 'traffic').length }}</b><span>流量包 · 专属 {{ packages.filter(p => p.user_group_ids?.length).length }}</span></div>
    </div>
    <n-spin :show="loading">
      <div v-if="packages.length" class="card-grid">
        <!-- 展示卡片 / 普通按钮：套餐沿用卡片拖动排序，排序把手兼容触摸和键盘方向键。 -->
        <div v-for="p in packages" :key="p.id" class="list-card package-sort-card" :data-package-id="p.id"
             :class="{ dragging: draggingPackageId === p.id, 'drag-over': dragOverPackageId === p.id }"
             :draggable="!reordering" @dragstart="handlePackageDragStart(p.id, $event)"
             @dragover.prevent="handlePackageDragOver(p.id, $event)" @drop.prevent="handlePackageDrop(p.id, $event)"
             @dragend="clearPackageDrag">
          <div class="lc-head">
            <span class="lc-title">{{ p.name || '—' }}</span>
            <n-tag v-if="p.user_group_ids?.length" type="info" size="tiny" :bordered="false" :data-qz-hint="userGroupNames(p.user_group_ids)">
              专属
            </n-tag>
            <n-tag :type="p.enabled !== false ? 'success' : 'default'" size="tiny" :bordered="false">{{ p.enabled !== false ? '上架' : '下架' }}</n-tag>
          </div>
          <div class="lc-meta">
            <span class="kv"><!-- 区分-信息牌：套餐种类是业务身份，不表示操作成功。 -->
            <n-tag type="info" size="tiny" :bordered="false">{{ p.type === 'traffic' ? '流量' : '计划' }}</n-tag></span>
            <span class="kv">积分 <b>{{ p.price_points }}</b></span>
            <span class="kv">库存 <b>{{ p.stock < 0 ? '不限' : p.stock }}</b></span>
            <span class="kv">订阅 <b>{{ p.subscribers || 0 }}</b></span>
          </div>
          <div class="lc-meta" style="color:var(--text-2);">
            <span class="kv">{{ fmtTotal(p.traffic_bytes) }}</span>
            <span v-if="p.type === 'plan'" class="kv">每日 Edge {{ p.edge_request_limit ? p.edge_request_limit.toLocaleString() + ' 次' : '不限' }}</span>
            <span v-if="p.duration_days" class="kv">{{ p.duration_days }}天</span>
            <span v-if="p.type === 'plan' && p.queue_key" class="kv">续期组 <b>{{ p.queue_key }}</b></span>
          </div>
          <!-- 多时长套餐：把每档时长的价格摊开，免得只看到默认那档 -->
          <div v-if="p.options?.length > 1" class="lc-opts">
            <span v-for="(o, i) in p.options" :key="o.days" class="opt-chip" :class="{ def: i === 0 }">
              {{ o.days }}天 · {{ o.price_points }}分 · {{ fmtTotal(o.traffic_bytes) }} · 每日 Edge {{ o.edge_request_limit ? o.edge_request_limit.toLocaleString() + ' 次' : '不限' }}
            </span>
          </div>
          <div v-if="p.user_group_ids?.length" class="lc-meta" style="color:var(--text-3);">
            <span class="kv">仅限 <b>{{ userGroupNames(p.user_group_ids) }}</b> 购买</span>
          </div>
          <div v-if="p.description" class="lc-meta" style="color:var(--text-3);">{{ p.description }}</div>
          <div v-if="p.highlights?.length" class="lc-meta" style="color:var(--text-3);gap:4px 10px;">
            <span v-for="(h, i) in p.highlights" :key="i" class="kv">✓ {{ h }}</span>
          </div>
          <div class="lc-foot" style="flex-wrap:wrap;">
            <!-- 纯文本按钮：普通操作仅在悬浮和按下时显示灰色弧边底。 -->
            <n-button size="tiny" class="default-arc-button" @click="openForm(p)">编辑</n-button>
            <!-- 纯文本按钮：上下架属于列表操作，悬浮时显示灰底。 -->
            <n-button v-if="p.enabled !== false" size="tiny" class="action-button action-button--normal" @click="handleRetire(p)">下架</n-button>
            <n-button v-else size="tiny" class="action-button action-button--normal" @click="handleEnable(p.id)">上架</n-button>
            <!-- 删除按钮：统一红字透明底，悬浮浅灰；保留原删除处理与确认流程。 -->
            <n-button size="tiny" quaternary class="delete-button" type="error" @click="handleDelete(p)">删除</n-button>
            <span class="spacer" />
            <!-- 普通按钮：拖动把手32px命中；方向键前后移动，触摸从把手直接拖动。 -->
            <button type="button" class="package-drag-handle" :disabled="reordering" :aria-label="`调整${p.name}顺序`"
                    data-qz-hint="拖动排序，方向键调整顺序" @keydown="handlePackageSortKey(p.id, $event)"
                    @pointerdown="startPackageTouchDrag(p.id, $event)" @pointermove="movePackageTouchDrag"
                    @pointerup="finishPackageTouchDrag" @pointercancel="clearPackageDrag">
              <span class="package-drag-dots" :style="{ filter: `url(#${dragMergeId})` }" aria-hidden="true"><i v-for="dot in 6" :key="dot" /></span>
            </button>
          </div>
        </div>
      </div>
      <n-empty v-else-if="!loading" description="暂无套餐" style="padding:40px 0;" />
    </n-spin>

    <n-modal v-model:show="showForm" preset="card" :title="editing ? '编辑套餐' : '创建套餐'" style="max-width:520px;">
      <n-form label-placement="left" label-width="100">
        <!-- 填写框 -->
        <n-form-item label="名称"><n-input v-model:value="form.name" /></n-form-item>
        <n-form-item label="类型">
          <MenuSelect v-model:value="form.type" :options="[{label:'流量包',value:'traffic'},{label:'订阅计划',value:'plan'}]" />
        </n-form-item>
        <n-form-item v-if="form.type==='plan'" label="续期组">
          <div style="width:100%;">
            <n-input v-model:value="form.queue_key" placeholder="留空 = 仅与当前套餐续期排队" />
            <div style="margin-top:4px;font-size:12px;color:var(--text-3);line-height:1.5;">
              两个套餐填写相同续期组时互相排队；不同组立即生效。仅限字母、数字、点、下划线和短横线。
            </div>
          </div>
        </n-form-item>
        <n-form-item label="描述"><n-input v-model:value="form.description" type="textarea" :autosize="{ minRows: 1, maxRows: 3 }" placeholder="套餐一句话说明" /></n-form-item>
        <n-form-item label="亮点">
          <div style="width:100%;">
            <n-dynamic-input v-model:value="form.highlights" :max="8" placeholder="一条卖点，如：全球 50+ 节点 / 不限速 / 7×24 客服">
              <template #action="{ index, create, remove }">
                <div class="highlight-actions">
                  <!-- 删除按钮：删除当前卖点复用红字透明底，不沿用组件内置圆形减号。 -->
                  <n-button size="tiny" type="error" quaternary class="delete-button" aria-label="删除卖点" @click="remove(index)">删除</n-button>
                  <!-- 标准默认弧边按钮：添加卖点沿用中性描边，保留最多8条限制。 -->
                  <n-button size="tiny" class="default-arc-button" :disabled="form.highlights.length >= 8" aria-label="添加卖点" @click="create(index)">＋</n-button>
                </div>
              </template>
            </n-dynamic-input>
            <div style="margin-top:4px;font-size:12px;color:var(--text-3);line-height:1.5;">
              一行一个卖点，商城里会以清单形式展示，最多 8 条。留空则不显示。
            </div>
          </div>
        </n-form-item>
        <!-- 订阅计划：时长可以有多档，用户在商城里自己挑；流量按档单独给，
             因为一份套餐的流量在有效期内不会按月重置，长档不加量就是更亏。 -->
        <n-form-item v-if="form.type==='plan'" label="时长/价格">
          <div style="width:100%;">
            <div class="opt-head">
              <span>套餐天数</span><span>流量 (GB)</span><span>积分</span><span>每日 Edge 次数</span><span />
            </div>
            <div v-for="(o, i) in form.options" :key="i" class="opt-row">
              <n-input-number v-model:value="o.days" :min="1" :show-button="false" placeholder="30" />
              <n-input-number v-model:value="o.traffic_gb" :min="0.01" :show-button="false" placeholder="100" />
              <n-input-number v-model:value="o.price" :min="0" :show-button="false" placeholder="100" />
              <n-input-number v-model:value="o.edge_requests" :min="0" :show-button="false" placeholder="每日次数，0 = 不限" />
              <!-- 删除按钮：统一红字透明底，悬浮浅灰；保留原删除处理与确认流程。 -->
              <n-button type="error" size="tiny" quaternary class="delete-button" :disabled="form.options.length <= 1"
                        data-qz-hint="删除该档" aria-label="删除该档" @click="removeOption(i)">✕</n-button>
            </div>
            <div class="opt-actions">
              <!-- 纯文本按钮：普通操作仅在悬浮和按下时显示灰色弧边底。 -->
              <n-button size="tiny" dashed :disabled="form.options.length >= 8" @click="addOption()">+ 添加时长</n-button>
              <span class="opt-quick">快捷：</span>
              <n-button v-for="d in [7, 30, 90, 180, 365]" :key="d" size="tiny" quaternary
                        :disabled="form.options.length >= 8 || form.options.some(o => o.days === d)"
                        @click="addOption(d)">{{ d }}天</n-button>
            </div>
            <div class="opt-tip">
              第一档是默认档：商城卡片默认选中它，管理员分配套餐不指定时长时也用它。
              最多 8 档，天数不能重复。只留一档就是普通的单时长套餐。
              快捷添加会按第一档的单价自动折算流量和积分，可再手动改。
            </div>
          </div>
        </n-form-item>
        <template v-else>
          <n-form-item label="流量 (GB)"><n-input-number v-model:value="form.traffic_gb" :min="0.01" style="width:100%;" /></n-form-item>
          <n-form-item label="天数"><n-input-number v-model:value="form.days" :min="0" style="width:100%;" /></n-form-item>
          <n-form-item label="积分"><n-input-number v-model:value="form.price" :min="0" style="width:100%;" /></n-form-item>
        </template>
        <n-form-item label="库存（-1不限）"><n-input-number v-model:value="form.stock" :min="-1" style="width:100%;" /></n-form-item>
        <n-form-item v-if="form.type==='plan'" label="节点分组">
          <MenuSelect v-model:value="form.group_ids" :options="groupOptions" multiple placeholder="买了这个套餐，能用哪些节点" />
        </n-form-item>
        <n-form-item label="可购买用户组">
          <div style="width:100%;">
            <MenuSelect
              v-model:value="form.user_group_ids"
              :options="userGroupOptions"
              multiple
              clearable
              placeholder="留空 = 所有人都能买"
            />
            <div style="margin-top:4px;font-size:12px;color:var(--text-3);line-height:1.5;">
              {{ form.user_group_ids.length
                ? '专属套餐：只有所选用户组的成员能看到并购买。'
                : '公开套餐：所有用户都能购买。选择用户组后即变为专属。' }}
            </div>
          </div>
        </n-form-item>
      </n-form>
      <!-- 高亮弧边按钮：悬浮及点击后聚焦提亮，点击保持悬浮色且不改变位置；loading仅绑定真实请求。 -->
      <n-button type="primary" class="highlight-arc-button" block :loading="saving" @click="handleSave">保存</n-button>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import MenuSelect from '@/components/MenuSelect.vue'
import { ref, reactive, computed, onMounted, useId } from 'vue'
import {
  NSpin, NButton, NModal, NForm, NFormItem, NInput, NInputNumber,
  NTag, NEmpty, NDynamicInput, useMessage, useDialog
} from 'naive-ui'
import { apiList, apiPost, apiPut, apiDelete } from '@/api'
import { fmtTotal, yuan } from '@/utils/format'

// 普通按钮 / 组件绘制动画：每实例独立SVG过滤器，避免多个页面/浮层ID冲突。
const dragMergeId = `package-drag-${useId().replace(/:/g, '')}`
const message = useMessage()
const dialog = useDialog()
const packages = ref<any[]>([])
const groups = ref<any[]>([])
const userGroups = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const reordering = ref(false)
const draggingPackageId = ref<number | null>(null)
const dragOverPackageId = ref<number | null>(null)
const syncing = ref(false)
const showForm = ref(false)
const editing = ref<any>(null)
type OptRow = { days: number | null; traffic_gb: number | null; price: number | null; edge_requests: number | null }
const form = reactive({ name: '', type: 'traffic', queue_key: '', description: '', highlights: [] as string[], traffic_gb: 100, days: 30, price: 100, edge_requests: 0, stock: -1, options: [] as OptRow[], group_ids: [] as number[], user_group_ids: [] as number[] })

const GB = 1024 * 1024 * 1024

// 订阅计划的时长档位。表单里始终至少有一档：单档保存成普通套餐（不写
// options），多档才写成可选时长。
function addOption(days?: number) {
  const first = form.options[0]
  if (days && first?.days) {
    // 按第一档的单价折算，长档通常还要打折——这里只给个起点，管理员再改。
    const k = days / first.days
    form.options.push({
      days,
      traffic_gb: Math.round((first.traffic_gb || 0) * k * 100) / 100,
      price: Math.round((first.price || 0) * k),
      edge_requests: first.edge_requests || 0,
    })
  } else {
    form.options.push({ days: days || null, traffic_gb: first?.traffic_gb ?? 100, price: first?.price ?? 0, edge_requests: first?.edge_requests ?? 0 })
  }
}
function removeOption(i: number) {
  if (form.options.length > 1) form.options.splice(i, 1)
}

// groups = node groups (which nodes a plan grants); userGroups = who may buy it.
const groupOptions = computed(() => groups.value.map(g => ({ label: g.name, value: g.id })))
const userGroupOptions = computed(() => userGroups.value.map(g => ({ label: g.name, value: g.id })))

function userGroupNames(ids: number[]) {
  return ids
    .map(id => userGroups.value.find(g => g.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

// 已保存的套餐若没有多档，就用它自身的天数/流量/积分当作第一档，这样把类型
// 切成「订阅计划」时表格里是原来的数，而不是空的。
function optRowsOf(pkg?: any): OptRow[] {
  const opts = Array.isArray(pkg?.options) ? pkg.options : []
  if (opts.length) return opts.map((o: any) => ({ days: o.days, traffic_gb: (o.traffic_bytes || 0) / GB, price: o.price_points || 0, edge_requests: o.edge_request_limit || 0 }))
  return [{ days: pkg?.duration_days || 30, traffic_gb: pkg ? (pkg.traffic_bytes || 0) / GB : 100, price: pkg?.price_points ?? 100, edge_requests: pkg?.edge_request_limit || 0 }]
}

function openForm(pkg?: any) {
  editing.value = pkg || null
  if (pkg) {
    Object.assign(form, {
      name: pkg.name, type: pkg.type, queue_key: pkg.queue_key || '', description: pkg.description || '',
      highlights: Array.isArray(pkg.highlights) ? [...pkg.highlights] : [],
      traffic_gb: (pkg.traffic_bytes || 0) / GB, days: pkg.duration_days || 0,
      price: pkg.price_points || 0, edge_requests: pkg.edge_request_limit || 0, stock: pkg.stock ?? -1,
      options: optRowsOf(pkg),
      group_ids: pkg.group_ids || [], user_group_ids: pkg.user_group_ids || [],
    })
  } else {
    Object.assign(form, { name: '', type: 'traffic', queue_key: '', description: '', highlights: [], traffic_gb: 100, days: 30, price: 100, edge_requests: 0, stock: -1, options: optRowsOf(), group_ids: [], user_group_ids: [] })
  }
  showForm.value = true
}

async function handleSave() {
  saving.value = true
  try {
    const { traffic_gb, days, price, edge_requests, options, ...rest } = form
    const isPlan = form.type === 'plan'
    // 计划的价格/流量/天数都来自档位表；单档不写 options，存成普通套餐。
    const opts = isPlan
      ? options.map(o => ({ days: o.days || 0, price_points: o.price || 0, traffic_bytes: Math.round((o.traffic_gb || 0) * GB), edge_request_limit: o.edge_requests || 0 }))
      : []
    const first = opts[0]
    const body = {
      ...rest,
      queue_key: isPlan ? form.queue_key : '',
      options: opts.length > 1 ? opts : [],
      traffic_bytes: isPlan ? (first?.traffic_bytes || 0) : Math.round(traffic_gb * GB),
      duration_days: isPlan ? (first?.days || 0) : days,
      price_points: isPlan ? (first?.price_points || 0) : price,
      edge_request_limit: isPlan ? (first?.edge_request_limit || 0) : (edge_requests || 0),
    }
    if (editing.value) await apiPut(`/api/admin/packages/${editing.value.id}`, body)
    else await apiPost('/api/admin/packages', body)
    message.success('保存成功'); showForm.value = false; editing.value = null; await load()
  } catch (e: any) { message.error(e.message) } finally { saving.value = false }
}

function forceSyncPackages() {
  dialog.warning({
    // 高亮弧边按钮：确认主动作复用统一样式，弹窗风险说明和业务回调保持。
    positiveButtonProps: { type: 'primary' },
    title: '确认强制推送',
    content: '这会把所有用户仍持有的订阅套餐同步为当前最新定义，并清零流量与 Edge 日次数已用量。购买记录、积分、有效期和排队状态保留。操作不可撤销，确定继续？',
    positiveText: '确认推送并重置额度',
    negativeText: '取消',
    onPositiveClick: async () => {
      syncing.value = true
      try {
        const result = await apiPost<any>('/api/admin/packages/force-sync')
        message.success(`已推送 ${result?.users || 0} 位用户、${result?.buckets || 0} 份套餐`)
        await load()
      } catch (e: any) {
        message.error(e.message || '强制推送失败')
      } finally {
        syncing.value = false
      }
    },
  })
}

// 展示卡片 / 普通按钮：拖动、触摸和键盘共用完整ID顺序；保存失败恢复原排序。
async function reorderPackage(sourceId: number, targetId: number, after: boolean) {
  if (sourceId === targetId || reordering.value) return
  const previous = [...packages.value]
  const next = [...previous]
  const from = next.findIndex(p => p.id === sourceId)
  if (from < 0 || !next.some(p => p.id === targetId)) return
  const [moved] = next.splice(from, 1)
  next.splice(next.findIndex(p => p.id === targetId) + Number(after), 0, moved)
  if (next.every((p, i) => p.id === previous[i].id)) return
  packages.value = next
  reordering.value = true
  try {
    await apiPost('/api/admin/packages/reorder', { ids: next.map(p => p.id) })
  } catch (e: any) {
    packages.value = previous
    message.error(e.message || '排序失败')
  } finally { reordering.value = false }
}
function clearPackageDrag() {
  draggingPackageId.value = null
  dragOverPackageId.value = null
}
function handlePackageDragStart(id: number, event: DragEvent) {
  if (reordering.value) { event.preventDefault(); return }
  draggingPackageId.value = id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(id))
  }
}
function handlePackageDragOver(id: number, event: DragEvent) {
  if (draggingPackageId.value === null || draggingPackageId.value === id || reordering.value) return
  dragOverPackageId.value = id
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
}
function handlePackageDrop(id: number, event: DragEvent) {
  const sourceId = draggingPackageId.value
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  clearPackageDrag()
  if (sourceId !== null) void reorderPackage(sourceId, id, event.clientY > box.top + box.height / 2)
}
function handlePackageSortKey(id: number, event: KeyboardEvent) {
  const direction = ({ ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 } as Record<string, number>)[event.key]
  if (!direction) return
  event.preventDefault()
  const target = packages.value[packages.value.findIndex(p => p.id === id) + direction]
  if (target) void reorderPackage(id, target.id, direction > 0)
}
function startPackageTouchDrag(id: number, event: PointerEvent) {
  if (event.pointerType === 'mouse' || reordering.value) return
  draggingPackageId.value = id
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function packageAtPointer(event: PointerEvent) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('.package-sort-card')
}
function movePackageTouchDrag(event: PointerEvent) {
  if (event.pointerType === 'mouse' || draggingPackageId.value === null) return
  const target = packageAtPointer(event)
  dragOverPackageId.value = target ? Number(target.dataset.packageId) : null
}
function finishPackageTouchDrag(event: PointerEvent) {
  if (event.pointerType === 'mouse') return
  const sourceId = draggingPackageId.value
  const target = packageAtPointer(event)
  clearPackageDrag()
  if (sourceId === null || !target) return
  const box = target.getBoundingClientRect()
  void reorderPackage(sourceId, Number(target.dataset.packageId), event.clientY > box.top + box.height / 2)
}

// 下架 refunds every holder and clears their plan — irreversible and moves points,
// so it must be confirmed with the impact spelled out.
function handleRetire(p: any) {
  const cnt = p.subscribers || 0
  dialog.warning({
    // 高亮弧边按钮：确认主动作复用统一样式，弹窗风险说明和业务回调保持。
    positiveButtonProps: { type: 'primary' },
    title: '确认下架套餐',
    content: cnt > 0
      ? `「${p.name}」当前有 ${cnt} 位用户持有。下架会按剩余流量/时间比例给他们退款并清空该套餐，操作不可撤销。确定继续？`
      : `确定下架「${p.name}」？下架后不可购买（如仍有持有者会被退款并清空）。`,
    positiveText: '下架', negativeText: '取消',
    onPositiveClick: async () => {
      try { await apiPost(`/api/admin/packages/${p.id}/retire`); message.success('已下架'); await load() }
      catch (e: any) { message.error(e.message) }
    },
  })
}
async function handleEnable(id: number) {
  try { await apiPost(`/api/admin/packages/${id}/enable`); message.success('已上架'); await load() } catch (e: any) { message.error(e.message) }
}
function handleDelete(p: any) {
  dialog.warning({
    // 高亮弧边按钮：确认主动作复用统一样式，弹窗风险说明和业务回调保持。
    positiveButtonProps: { type: 'primary' },
    title: '确认删除套餐',
    content: `确定永久删除「${p.name}」？该操作不可撤销。若仍有用户持有，请先下架。`,
    positiveText: '删除', negativeText: '取消',
    onPositiveClick: async () => {
      try { await apiDelete(`/api/admin/packages/${p.id}`); message.success('已删除'); await load() }
      catch (e: any) { message.error(e.message) }
    },
  })
}

async function load() {
  loading.value = true
  try {
    const [pkgs, g, ug] = await Promise.all([
      apiList('/api/admin/packages'),
      apiList('/api/admin/node-groups').catch(() => []),
      apiList('/api/admin/user-groups').catch(() => []),
    ])
    packages.value = pkgs; groups.value = g; userGroups.value = ug
  } catch (e: any) { message.error('加载失败：' + (e?.message || '请稍后重试')) } finally { loading.value = false }
}
onMounted(load)
</script>

<style scoped>
/* 展示卡片 / 普通按钮：沿用节点卡拖动反馈和同组32px把手，窄屏保留换行。 */
.package-sort-card { cursor: grab; }
.package-sort-card.dragging { opacity: .45; }
.package-sort-card.drag-over { background: var(--card-hover) !important; }
.package-sort-card .spacer { flex: 1; }
.package-drag-handle { display:inline-grid; place-items:center; width:32px; height:32px; padding:0; border:0; border-radius:50%; background:transparent; color:var(--text-3); box-shadow:none; font:inherit; cursor:grab; touch-action:none; transition:background-color var(--button-hover-duration) ease,color var(--button-hover-duration) ease,box-shadow var(--button-hover-duration) ease; }
.package-drag-handle:active { cursor:grabbing; background:var(--card-hover); }
.package-drag-handle:focus-visible { outline:2px solid var(--control-ink); outline-offset:2px; }
.package-drag-filter { position:absolute; width:0; height:0; overflow:hidden; pointer-events:none; }
.package-drag-dots { position:relative; width:16px; height:16px; color:var(--text-3); pointer-events:none; }
.package-drag-dots::after { content:''; position:absolute; left:calc(50% - 1.25px); top:calc(50% - 6.5px); width:2.5px; height:13px; border-radius:2px; background:currentColor; opacity:0; transform:scaleY(.2); transition:opacity var(--button-hover-duration) ease,transform var(--button-hover-duration) ease; }
.package-drag-dots i { position:absolute; left:calc(50% - 1.25px); top:calc(50% - 1.25px); width:2.5px; height:2.5px; border-radius:50%; background:currentColor; --dot-x:-2px; --dot-y:-4px; transform:translate(var(--dot-x),var(--dot-y)); transition:transform var(--button-hover-duration) ease; }
.package-drag-dots i:nth-child(even) { --dot-x:2px; }
.package-drag-dots i:nth-child(3), .package-drag-dots i:nth-child(4) { --dot-y:0px; }
.package-drag-dots i:nth-child(5), .package-drag-dots i:nth-child(6) { --dot-y:4px; }
.package-drag-handle:active .package-drag-dots i, .package-drag-handle:focus-visible .package-drag-dots i, .package-sort-card.dragging .package-drag-dots i { transform:translate(0,var(--dot-y)) scaleY(1.8); }
.package-drag-handle:active .package-drag-dots::after, .package-drag-handle:focus-visible .package-drag-dots::after, .package-sort-card.dragging .package-drag-dots::after { opacity:1; transform:scaleY(1); }
@media (hover:hover) and (pointer:fine) {
  .package-drag-handle:hover { background:var(--card-hover); }
  .package-drag-handle:hover .package-drag-dots i { transform:translate(0,var(--dot-y)) scaleY(1.8); }
  .package-drag-handle:hover .package-drag-dots::after { opacity:1; transform:scaleY(1); }
}
@media (pointer:coarse) { .package-drag-handle { width:44px; height:44px; } }
@media (prefers-reduced-motion:reduce) { .package-drag-handle, .package-drag-dots i, .package-drag-dots::after { transition:none; } }

/* 删除按钮 / 标准默认弧边按钮：动态卖点动作保持独立间距，输入内容可收缩。 */
.highlight-actions { display: flex; align-items: center; gap: 8px; margin-left: 8px; flex-shrink: 0; }
/* 时长档位表：三列等宽 + 删除按钮，列头只写一次 */
.opt-head, .opt-row {
  display: grid;
  grid-template-columns: 0.8fr 1fr 0.8fr 1.25fr 36px;
  gap: 6px;
  align-items: center;
}
.opt-head { font-size: 12px; color: var(--text-3); margin-bottom: 4px; }
.opt-row { margin-bottom: 6px; }
.opt-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.opt-quick { font-size: 12px; color: var(--text-3); margin-left: 4px; }
.opt-tip { margin-top: 6px; font-size: 12px; color: var(--text-3); line-height: 1.5; }

.lc-opts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.opt-chip {
  font-size: 11px;
  color: var(--text-2);
  background: var(--bg-2, #f6f6f6);
  border: 1px solid var(--border);
  border-radius: var(--r);
  padding: 2px 8px;
  white-space: nowrap;
}
.opt-chip.def { color: var(--text); font-weight: 600; }

/* 展示卡片 */
.package-summary-card {
  box-shadow: none;
  transition: box-shadow .25s ease;
  transform: none;
  opacity: 1;
}
/* 悬浮效果：悬停只增加阴影，纸面、边框和位置保持不变。 */
.package-summary-card:hover, .package-summary-card:focus-visible {
  border-color: var(--border);
  background: var(--card);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.08);
  transform: none;
  opacity: 1;
}
</style>
