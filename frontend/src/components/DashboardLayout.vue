<template>
  <div class="app-shell" :class="{ mobile: isMobile, 'is-embedded': embedded, 'standalone-chrome': touchStandalone, 'touch-desktop': touchDesktop }">
    <!-- 桌面侧边栏 -->
    <aside v-if="!isMobile && !embedded" class="app-sider sidebar-surface sidebar-motion-rail" :class="{ 'is-collapsed': sidebarCollapsed }">
      <!-- 顶栏 / 品牌标识：桌面品牌区保留玻璃材质并跟随顶栏滚动和菜单状态。 -->
      <div class="sidebar-brand-region">
        <router-link class="sidebar-brand" :class="{ 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null }" to="/">
          <div class="sidebar-logo"><BrandMark :size="40" /></div>
          <div class="brand-copy">
            <span class="brand-text">{{ config.config.site_name || 'Kreeproxy' }}</span>
            <span class="brand-caption">服务控制台</span>
          </div>
        </router-link>
        <!-- 品牌标识 / 数字展示：版本入口与首页链接独立，检查更新仅对管理员可用。 -->
        <div class="sidebar-brand-version">
          <ProjectVersion :version="version.version || ''" :label="config.config.site_name || 'Kreeproxy'"
            :status="auth.isAdmin ? version.status : undefined" :can-check="auth.isAdmin"
            :update-available="auth.isAdmin && version.available" @check="checkVersion" />
        </div>
      </div>
      <nav id="desktop-sidebar-nav" class="sidebar-menu">
        <div class="sidebar-menu-track">
          <!-- 填写框 -->
          <div class="sidebar-filter">
            <input v-model="sidebarQuery" type="search" placeholder="筛选导航" aria-label="筛选导航" autocomplete="off" @keydown.esc="sidebarQuery = ''" />
            <kbd v-if="!sidebarQuery" aria-hidden="true">/</kbd>
          </div>
          <!-- 侧边栏 / 菜单归类级别：桌面展开状态受控；收起后仅保留最外层可操作入口的 SVG。 -->
          <!-- 提示信息：筛选空状态占据菜单结果区，与有结果的位置一致。 -->
          <div v-if="sidebarQuery.trim() && !menuOptions.length" class="sidebar-search-empty" role="status">无结果</div>
          <!-- 侧边栏 / 组件绘制动画：桌面和手机复用同一源码动效，业务菜单与选择处理保持。 -->
          <KreeperSidebarMenu v-show="!(sidebarQuery.trim() && !menuOptions.length)" :footer-label-target="sidebarFooterLabelTarget" :value="activeKey" :options="menuOptions" :collapsed="sidebarCollapsed" :reveal-matches="!!sidebarQuery.trim()" :expanded-keys="sidebarExpandedKeys" @update:expanded-keys="updateSidebarExpandedKeys" @update:value="handleMenuSelect" />
        </div>
      </nav>
      <!-- 侧边栏折叠按钮：桌面切换完整导航与图标轨道，移动端继续使用抽屉；桌面与移动 Drawer 共用同一 footer 样式。 -->
      <div class="sidebar-footer">
        <button
          class="sidebar-collapse-button"
          type="button"
          :aria-label="sidebarCollapsed ? '展开侧栏' : '收起侧栏'"
          :aria-expanded="!sidebarCollapsed"
          aria-controls="desktop-sidebar-nav"
          :data-qz-hint="sidebarCollapsed ? '展开侧栏' : '收起侧栏'"
          @click="toggleSidebar"
        >
          <SidebarCollapseSymbol :collapsed="sidebarCollapsed" />
          <span ref="sidebarFooterLabelTarget" class="sidebar-footer-label" :aria-hidden="sidebarCollapsed" />
        </button>
      </div>
    </aside>

    <!-- 侧边栏：手机抽屉沿用竖屏菜单、品牌和底部几何；仅菜单原生滚动且隐藏滚动条。 -->
    <n-drawer v-if="!embedded" v-model:show="drawerShow" placement="left" :width="300" :block-scroll="true"
              class="mobile-sidebar-drawer-root" content-class="mobile-sidebar-drawer">
      <n-drawer-content :native-scrollbar="true" body-content-style="padding:0;">
        <div class="sidebar-surface mobile-sidebar">
          <!-- 顶栏 / 品牌标识：手机与竖屏共用64px玻璃表面和底线。 -->
          <div class="sidebar-brand-region">
            <router-link class="sidebar-brand" :class="{ 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null }" to="/" @click="drawerShow = false">
              <div class="sidebar-logo"><BrandMark :size="40" /></div>
              <div class="brand-copy">
                <span class="brand-text">{{ config.config.site_name || 'Kreeproxy' }}</span>
                <span class="brand-caption">服务控制台</span>
              </div>
            </router-link>
            <!-- 品牌标识 / 数字展示：版本入口与首页链接独立，检查更新仅对管理员可用。 -->
            <div class="sidebar-brand-version">
              <ProjectVersion :version="version.version || ''" :label="config.config.site_name || 'Kreeproxy'"
                :status="auth.isAdmin ? version.status : undefined" :can-check="auth.isAdmin"
                :update-available="auth.isAdmin && version.available" @check="checkVersion" />
            </div>
          </div>
          <nav id="mobile-sidebar-nav" class="sidebar-menu">
            <div class="sidebar-menu-track">
              <!-- 填写框 -->
              <div class="sidebar-filter">
                <input v-model="sidebarQuery" type="search" placeholder="筛选导航" aria-label="筛选导航" autocomplete="off" @keydown.esc="sidebarQuery = ''" />
                <kbd v-if="!sidebarQuery" aria-hidden="true">/</kbd>
              </div>
              <!-- 提示信息：手机筛选空状态同样替换菜单结果区。 -->
              <div v-if="sidebarQuery.trim() && !menuOptions.length" class="sidebar-search-empty" role="status">无结果</div>
              <KreeperSidebarMenu v-else animate-on-mount :value="activeKey" :options="menuOptions" :reveal-matches="!!sidebarQuery.trim()" :default-expanded-keys="defaultExpandedKeys" @update:value="goAndClose" />
            </div>
          </nav>
          <!-- 侧边栏折叠按钮：移动端沿用同一 footer 几何，收起即关闭 Drawer。 -->
          <div class="sidebar-footer">
            <button
              class="sidebar-collapse-button"
              type="button"
              aria-label="收起侧栏"
              aria-expanded="true"
              aria-controls="mobile-sidebar-nav"
              data-qz-hint="收起侧栏"
              @click="drawerShow = false"
            >
              <SidebarCollapseSymbol :collapsed="false" />
              <span>收起侧栏</span>
            </button>
          </div>
        </div>
      </n-drawer-content>
    </n-drawer>

    <!-- 主区 -->
    <div class="app-main">
      <!-- 顶栏：直接复用原控件/菜单与回调，嵌入时只把内容挂到Host槽位。 -->
      <Teleport :to="topbarTarget || 'body'" :disabled="!topbarTarget">
      <component :is="topbarTarget ? 'div' : 'header'" v-if="!embedded || topbarTarget" :style="topbarTarget ? { display: 'contents' } : undefined" class="layout-header" :class="[topbarTarget ? 'console-kreeproxy-surface console-original-header' : '', { 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null }]">
        <div v-if="!topbarTarget" class="header-left">
          <!-- 悬浮菜单按钮 / 卡片SVG：Ionicons菜单图形随抽屉展开切Fill，命中与透明表面保留。 -->
          <button v-if="isMobile" class="icon-btn app-header-menu-toggle" @click="drawerShow = true" aria-label="菜单">
            <InterfaceIcon name="menu" :filled="drawerShow" class="app-header-menu-toggle-icon" :size="20" />
          </button>
          <span class="header-title">{{ currentTitle }}</span>
        </div>
        <!-- 填写框 -->
        <div v-if="!topbarTarget && !isMobile" class="header-search">
          <InterfaceIcon name="search" class="header-search-icon" :size="17" />
          <!-- 下拉选择菜单：沿用原权限过滤的搜索结果和快捷键。 -->
          <MenuSelect suggest placeholder="搜索功能" :options="searchOptions"
            @search="searchQuery = $event" @pick="handleSearchSelect" />
          <kbd>Ctrl K</kbd>
        </div>
        <div class="header-right">
          <template v-if="auth.isAdmin">
            <TopbarHoverMenu :open="openMenu === 'admin'" :options="adminQuickMenu" @open="setMenuOpen('admin', true)" @close="setMenuOpen('admin', false)" @select="handleAdminSelect">
              <template #trigger>
              <!-- 悬浮下拉菜单：管理入口与账户入口共享顶栏控件几何。 -->
              <n-button quaternary size="small" class="dashboard-dropdown-trigger topbar-language-reference-trigger topbar-hover-trigger" :aria-expanded="openMenu === 'admin'" aria-haspopup="menu">管理<span class="topbar-trigger-chevron" :class="{ 'is-open': openMenu === 'admin' }" aria-hidden="true" /></n-button>
              </template>
            </TopbarHoverMenu>
          </template>
          <!-- 悬浮下拉菜单：控制台账户入口采用共享的触发器悬浮几何。 -->
          <TopbarHoverMenu :open="openMenu === 'account'" :options="userMenu" @open="setMenuOpen('account', true)" @close="setMenuOpen('account', false)" @select="handleUserSelect">
            <template #trigger="{ activated }">
            <n-button quaternary size="small" aria-label="账户菜单" class="account-button dashboard-dropdown-trigger topbar-language-reference-trigger topbar-account-trigger topbar-hover-trigger" :aria-expanded="openMenu === 'account'" aria-haspopup="menu">
              <InterfaceIcon name="account" :filled="activated" class="topbar-account-icon" />
              <span v-if="!isMobile" class="account-name">{{ auth.user?.username }}</span>
              <span class="topbar-trigger-chevron" :class="{ 'is-open': openMenu === 'account' }" aria-hidden="true" />
            </n-button>
            </template>
          </TopbarHoverMenu>
        </div>
      </component>
      </Teleport>
      <main class="layout-content">
        <router-view v-slot="{ Component, route: viewRoute }">
          <div ref="routeShell" :key="viewRoute.path" class="route-page-shell">
            <component :is="Component" :key="viewRoute.path" />
          </div>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import ProjectVersion from './ProjectVersion.vue'
import { mergeProjectVersion, publishedVersion, type ProjectVersionSnapshot } from '@/utils/project-version'
import { apiGet } from '@/api'
import { shellViewportKey } from '@/composables/useShellViewport'
import MenuSelect from '@/components/MenuSelect.vue'
import { useConsoleLogout, useConsoleHeader } from '@/runtime/console-actions'
import { createSidebarNavigation, defaultExpandedKeys, type SidebarMenuOption } from '@/composables/useSidebarNavigation'
import { h, computed, inject, ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import KreeperSidebarMenu from './KreeperSidebarMenu.vue'
import { NDrawer, NDrawerContent, NButton } from 'naive-ui'
import type { MenuGroupOption, MenuOption } from 'naive-ui'
import InterfaceIcon from '@/components/InterfaceIcon.vue'
import SidebarCollapseSymbol from './SidebarCollapseSymbol.vue'
import { useAuthStore } from '@/stores/auth'
import { useConfigStore } from '@/stores/config'
import BrandMark from './BrandMark.vue'
import TopbarHoverMenu from './TopbarHoverMenu.vue'
import { openHelp } from '@/utils/help'
import { useMutualHoverMenu } from '@/utils/topbar-menu'
import { useShift5PageTransition } from '@/utils/shift5'
import { useTopbarScrollState } from '@/utils/topbar-glass'
import { qingzhouEmbeddedKey } from '@/runtime/runtime-keys'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const config = useConfigStore()
const embedded = inject(qingzhouEmbeddedKey, false)

// 品牌标识：独立站只读取项目后端的真实版本。嵌入时由原有桥接负责上报。
const version = ref<ProjectVersionSnapshot>({ available: false })
onMounted(async () => {
  if (embedded) return
  try {
    const report = await apiGet<{ version?: string }>('/api/health')
    version.value = mergeProjectVersion(version.value, report?.version)
  } catch { /* 未知版本显示占位，不阻塞菜单。 */ }
})
async function checkVersion() {
  if (embedded || !auth.isAdmin || version.value.status?.state === 'checking') return
  version.value = mergeProjectVersion(version.value, undefined, { state: 'checking' })
  try {
    const info = await apiGet<{ current?: string; latest?: string; update_available?: boolean }>('/api/admin/update/check')
    if (!auth.isAdmin) return
    if (typeof info?.update_available !== 'boolean') throw new Error('缺少检查结果')
    version.value = mergeProjectVersion(version.value, info.current, {
      state: info.update_available ? 'available' : 'current', latest: publishedVersion(info.latest),
    })
  } catch {
    version.value = mergeProjectVersion(version.value, undefined, { state: 'error' })
  }
}

// 侧边栏：单机详情仍归属监控管理，顶栏单独显示详情名称。
const isMonitorDetail = computed(() => route.name === 'admin-monitor-detail')
const activeKey = computed(() => isMonitorDetail.value ? '/admin/monitor' : route.path)
const searchQuery = ref('')
const sidebarQuery = ref('')
const sidebarCollapsed = ref(false)
const routeShell = ref<HTMLElement | null>(null)
// 加载反馈 / 组件绘制动画：设置页首次进入由整页壳门控，二级侧边栏与内容一起揭示；分区查询变化交给页面内部。
useShift5PageTransition(routeShell, () => route.name === 'admin-settings' ? route.path : route.fullPath, () => true, false)
const { isScrolled } = useTopbarScrollState()

// 侧边栏：独立站管理安全区，嵌入时不修改宿主的可视视口。
const { isMobile, drawerShow, touchDesktop, touchStandalone } = inject(shellViewportKey)!
const sidebarFooterLabelTarget = ref<HTMLElement | null>(null)
onUnmounted(() => { drawerShow.value = false })

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  if (sidebarCollapsed.value) {
    sidebarExpandedKeys.value = []
    sidebarQuery.value = ''
  }
}

// 侧边栏 / 菜单归类级别：折叠轨道中的分组入口先展开侧栏，子项不留在图标轨道内。
function updateSidebarExpandedKeys(keys: Array<string | number>) {
  if (sidebarCollapsed.value && keys.length) sidebarCollapsed.value = false
  sidebarExpandedKeys.value = keys
}

const { userMenuItems, shopItems, infoItems, adminOpsItems, adminNodeItems, adminSysItems, allMenuOptions } = createSidebarNavigation(() => auth.isAdmin)

const sidebarExpandedKeys = ref<Array<string | number>>([...defaultExpandedKeys])

function filterMenuOptions(options: MenuOption[], query: string): MenuOption[] {
  if (!query) return options
  return options.flatMap((option) => {
    const sidebarOption = option as SidebarMenuOption
    const label = (sidebarOption.sidebarLabel || (typeof option.label === 'string' ? option.label : '')).toLowerCase()
    const children = option.children ? filterMenuOptions(option.children, query) : []
    if (!label.includes(query) && !children.length) return []
    if (!option.children || label.includes(query)) return [option]
    return [{ ...option, children }]
  })
}

const menuOptions = computed(() => filterMenuOptions(allMenuOptions.value, sidebarQuery.value.trim().toLowerCase()))

const titleMap: Record<string, string> = {
  '/': '首页', '/dashboard': '控制台', '/sub': '订阅管理', '/shop': '订阅套餐',
  '/orders': '订单记录', '/points': '积分明细', '/notices': '公告通知', '/help': '帮助中心', '/account': '账户设置',
  '/admin': '管理概览', '/admin/upstreams': '上游管理', '/admin/users': '用户管理', '/admin/user-groups': '用户组', '/admin/packages': '套餐管理', '/admin/nodes': '节点管理',
  '/admin/singbox': 'sing-box', '/admin/certs': '证书管理', '/admin/orders': '订单管理', '/admin/servers': '服务器', '/admin/monitor': '监控管理',
  '/admin/settings': '系统设置', '/admin/reg-codes': '注册码', '/admin/api-tokens': 'API Token', '/admin/announcements': '公告管理', '/admin/manual-notifications': '手动通知', '/admin/help': '帮助文档',
  '/admin/update': '在线更新',
}
const currentTitle = computed(() => isMonitorDetail.value ? '监控详情' : titleMap[route.path] || config.config.site_name || 'Kreeproxy')
const requestConsoleLogout = useConsoleLogout()
const topbarTarget = useConsoleHeader(() => currentTitle.value)

const searchItems = computed(() => {
  const items = [
    { label: '首页', value: '/' },
    ...userMenuItems.map(item => ({ label: String(item.label), value: String(item.key) })),
    ...shopItems.map(item => ({ label: String(item.label), value: String(item.key) })),
    ...infoItems.value.map(item => ({ label: String(item.label), value: String(item.key) })),
  ]
  if (auth.isAdmin) {
    items.push(
      ...adminOpsItems.map(item => ({ label: String(item.label), value: String(item.key) })),
      ...adminNodeItems.map(item => ({ label: String(item.label), value: String(item.key) })),
      ...adminSysItems.map(item => ({ label: String(item.label), value: String(item.key) })),
    )
  }
  return items
})

const searchOptions = computed(() => {
  const query = (searchQuery.value || '').trim().toLowerCase()
  if (!query) return []
  return searchItems.value
    .filter(item => item.label.toLowerCase().includes(query) || item.value.toLowerCase().includes(query))
    .slice(0, 8)
})

const userMenu = [
  { label: '退出登录', key: 'logout', icon: () => h(InterfaceIcon, { name: 'logout' }) },
]
const adminQuickMenu = [
  { label: '上游管理', key: '/admin/upstreams' },
  { label: '管理概览', key: '/admin' },
  { label: '用户管理', key: '/admin/users' },
  { label: '系统设置', key: '/admin/settings' },
]
type HeaderMenu = 'admin' | 'account'
// 悬浮下拉菜单：共享一个打开状态，忽略旧菜单迟到的关闭事件，避免切换闪烁。
const { openMenu, setMenuOpen, closeMenu } = useMutualHoverMenu<HeaderMenu>()
// 悬浮下拉菜单：共享一个打开状态，忽略旧菜单迟到的关闭事件，避免切换闪烁。

function handleMenuSelect(key: string) {
  if (key === '/help') openHelp(config.config, router)
  else router.push(key)
}
function goAndClose(key: string) {
  drawerShow.value = false
  if (key === '/help') openHelp(config.config, router)
  else router.push(key)
}
function handleUserSelect(key: string) {
  closeMenu()
  if (key === 'logout') { if (requestConsoleLogout()) return; auth.logout(); router.push('/') }
}
function handleAdminSelect(key: string) {
  closeMenu()
  router.push(key)
}
function handleSearchSelect(path: string) {
  searchQuery.value = ''
  if (path === '/help') openHelp(config.config, router)
  else router.push(path)
}
function focusSearch(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    document.querySelector<HTMLInputElement>('.header-search input')?.focus()
  }
}

function focusSidebarFilter(event: KeyboardEvent) {
  if (event.key !== '/') return
  const active = document.activeElement as HTMLElement | null
  if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) return
  event.preventDefault()
  document.querySelector<HTMLInputElement>('.sidebar-filter input')?.focus()
}

onMounted(() => window.addEventListener('keydown', focusSearch))
onUnmounted(() => window.removeEventListener('keydown', focusSearch))
onMounted(() => window.addEventListener('keydown', focusSidebarFilter))
onUnmounted(() => window.removeEventListener('keydown', focusSidebarFilter))
</script>

<style src="../styles/sidebar-motion.css"></style>

<style scoped>
/* 品牌标识：品牌可原生打开新标签，版本触发器不占菜单和页脚空间。 */
.sidebar-brand-region { position: relative; flex: 0 0 auto; }
.sidebar-brand, .sidebar-brand:hover, .sidebar-brand:focus-visible { color: var(--text); text-decoration: none; }
.sidebar-brand:focus-visible { outline: 2px solid var(--control-ink); outline-offset: -2px; }
.sidebar-brand-version { position: absolute; right: 10px; bottom: 3px; max-width: 140px; z-index: 2; }
.app-sider.is-collapsed .sidebar-brand-version { display: none; }
@media (pointer: coarse) {
  .sidebar-brand-version { bottom: 0; right: 4px; }
}
/* 侧边栏 */
.app-shell { display: flex; min-height: var(--app-viewport-block-size); background: var(--bg); }
.app-shell:not(.is-embedded) { padding-inline: var(--shell-safe-left) var(--shell-safe-right); }
.sidebar-surface {
  --sidebar-bg: var(--bg);
  --sidebar-fg: oklch(21% 0 0);
  --sidebar-card: var(--bg);
  --sidebar-muted: oklch(55.6% 0 0);
  --sidebar-hover: #f0f0f0;
  --sidebar-selected: #f0f0f0;
  --sidebar-border: oklch(92% 0 0);
  --sidebar-brand: oklch(68.7% .208 38.8);
  --sidebar-ring: oklch(14.5% 0 0 / .35);
  --sidebar-content-gap: 20px;
  --sidebar-inline-inset: 16px;
  background: var(--sidebar-bg);
  color: var(--sidebar-fg);
  display: flex; flex-direction: column; container-type: inline-size;
}
.app-sider {
  /* QingZhou desktop rail: 16.5rem; the mobile drawer remains 300px. */
  box-sizing: border-box; width: 16.5rem; min-width: 16.5rem; max-width: 16.5rem; flex: 0 0 16.5rem; flex-shrink: 0; overflow: hidden;
  /* 侧边栏分界线：沿用折叠区顶部的中性边线。 */
  border-right: 1px solid var(--sidebar-border);
  position: sticky; top: 0; height: var(--app-viewport-block-size);
  transition: width .22s ease, min-width .22s ease, max-width .22s ease, flex-basis .22s ease;
}
.app-sider.is-collapsed { width: 72px; min-width: 72px; max-width: 72px; flex-basis: 72px; }
/* 顶栏 / 侧边栏：正文保持原生滚动；standalone 共用独立于正文的可视坐标，栏宽不变。 */
.app-shell.touch-desktop { --touch-rail-width: 16.5rem; }
.app-shell.touch-desktop .app-sider { position: fixed; inset-block: var(--shell-visual-top, 0px) 0; inset-inline-start: var(--shell-safe-left); height: var(--shell-visual-height, auto); z-index: 120; inline-size: var(--touch-rail-width); min-inline-size: var(--touch-rail-width); max-inline-size: var(--touch-rail-width); }
.app-shell.touch-desktop .app-sider.is-collapsed { inline-size: 72px; width: 72px; min-inline-size: 72px; max-inline-size: 72px; }
.app-shell.touch-desktop .app-main { margin-inline-start: var(--touch-rail-width); transition: margin-inline-start .22s ease; }
.app-shell.touch-desktop .app-sider.is-collapsed ~ .app-main { margin-inline-start: 72px; }
:is(.app-shell.touch-desktop, .app-shell.mobile.standalone-chrome) .app-main { padding-block-start: calc(var(--app-header-total-height) + var(--shell-visual-top, 0px)); }
:is(.app-shell.touch-desktop, .app-shell.mobile.standalone-chrome) .layout-header { position: fixed; inset-block-start: var(--shell-visual-top, 0px); inset-inline-end: calc(var(--shell-safe-right) + var(--shell-page-gutter)); width: auto; }
.app-shell.touch-desktop .layout-header { inset-inline-start: calc(var(--shell-safe-left) + var(--touch-rail-width)); }
.app-shell.touch-desktop .app-sider.is-collapsed ~ .app-main .layout-header { inset-inline-start: calc(var(--shell-safe-left) + 72px); }
.app-shell.mobile.standalone-chrome .layout-header { inset-inline-start: var(--shell-safe-left); width: auto; }
.app-shell.touch-desktop .sidebar-footer { inline-size: 100%; max-inline-size: 100%; }
.mobile-sidebar {
  width: 100%; height: 100%; min-height: 100%;
}
.sidebar-brand {
  display: flex; align-items: center; gap: 10px;
  min-height: 64px; padding: 10px 16px;
  cursor: pointer;
}
/* 顶栏 / 品牌标识：桌面、竖屏与手机共享64px高度、玻璃材质和底线。 */
.app-sider .sidebar-brand,
.mobile-sidebar .sidebar-brand {
  box-sizing: border-box; flex: 0 0 var(--app-header-total-height);
  height: var(--app-header-total-height); min-height: var(--app-header-total-height);
  padding: var(--shell-safe-top) 16px 0;
  border-bottom: 1px solid var(--topbar-divider);
  background: var(--topbar-surface);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
  transition: background-color .24s cubic-bezier(.4, 0, .6, 1), border-color .24s cubic-bezier(.4, 0, .6, 1);
}
.sidebar-logo {
  width: 40px; height: 40px; display: grid; place-items: center;
  flex-shrink: 0;
}
.brand-copy { min-width: 0; display: flex; flex-direction: column; line-height: 20px; }
.brand-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: var(--ff-heading); font-size: 16px; line-height: 20px; font-weight: 500; letter-spacing: 0; }
.brand-caption { margin-top: 2px; color: var(--text-3); font-size: 12px; line-height: 16px; font-weight: 400; letter-spacing: 0; }
.app-sider.is-collapsed .sidebar-brand { justify-content: center; gap: 0; padding-inline: 15px; }
.app-sider.is-collapsed .brand-copy { width: 0; max-width: 0; overflow: hidden; opacity: 0; pointer-events: none; }
.sidebar-filter { position: relative; flex: 0 0 auto; margin: 20px 0; }
/* 填写框 */
.sidebar-filter input {
  width: 100%; height: 34px; padding: 6px 36px 6px 12px;
  border: 1px solid var(--sidebar-border); border-radius: 8px;
  background: var(--sidebar-card); color: var(--sidebar-fg);
  font: 400 14px/20px var(--ff); outline: none;
  transition: color .25s var(--ease-standard), background-color .25s var(--ease-standard), border-color .25s var(--ease-standard), box-shadow .25s var(--ease-standard);
}
.sidebar-filter input::before, .sidebar-filter input::after { transition: inherit; }
/* 筛选框不显示浏览器原生的搜索清除叉号，清空仍由 Esc 和输入编辑完成。 */
.sidebar-filter input[type="search"]::-webkit-search-cancel-button,
.sidebar-filter input[type="search"]::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
  display: none;
}
.sidebar-filter input::placeholder { color: var(--sidebar-muted); }
.sidebar-filter input:focus-visible { border-color: var(--control-ink); background: var(--sidebar-card); outline: 0; box-shadow: inset 0 0 0 1px var(--control-ink); }
.sidebar-filter kbd {
  position: absolute; top: 50%; right: 8px; display: inline-flex; align-items: center; justify-content: center;
  min-width: 20px; height: 20px; transform: translateY(-50%);
  padding: 0 4px; border: 1px solid var(--sidebar-border); border-radius: 8px;
  background: oklch(98.5% 0 0); color: var(--sidebar-muted);
  font: 600 11px/1 var(--ff-mono); pointer-events: none;
}
/* 提示信息：空状态位于正常菜单轨道，不绘制浮层。 */
.sidebar-search-empty { padding: 12px; color: var(--sidebar-muted); text-align: center; font: 400 13px/20px var(--ff-body); }
.sidebar-menu {
  overflow-anchor: none;
  box-sizing: border-box; flex: 1 1 auto; min-height: 0; width: 100%; min-width: 0; max-width: 100%; overflow-x: hidden; overflow-y: auto; scrollbar-gutter: stable; contain: inline-size; padding-block-end: var(--sidebar-content-gap);
  scrollbar-width: auto; scrollbar-color: auto;
}
/* 侧边栏：按实际分界线量净距。外栏内容宽(100cqi)减去导航可用宽(100%)就是原生槽宽。 */
.sidebar-menu-track { padding-inline: var(--sidebar-inline-inset); }
@supports (width: 1cqi) {
  .sidebar-menu-track {
    --sidebar-native-gutter: max(0px, calc(100cqi - 100%));
    padding-inline-start: max(var(--sidebar-inline-inset), var(--sidebar-native-gutter));
    padding-inline-end: max(0px, calc(var(--sidebar-inline-inset) - var(--sidebar-native-gutter)));
  }
}
/* 侧边栏：Drawer 只滚菜单，不显示原生滚动条。 */
.mobile-sidebar .sidebar-menu { scrollbar-gutter: auto; scrollbar-width: none; }
.mobile-sidebar .sidebar-menu::-webkit-scrollbar { display: none; }
/* 侧边栏：折叠轨道对称预留原生滚动槽，40px菜单面与品牌/底部按钮共用中心线。 */
.app-sider.is-collapsed .sidebar-menu { padding: 8px 0 var(--sidebar-content-gap); scrollbar-gutter: stable both-edges; }
.app-sider.is-collapsed .sidebar-menu-track { padding-inline: 0; }
.app-sider.is-collapsed :deep(.n-menu) { width: 40px !important; max-width: 100% !important; margin-inline: auto; }
.app-sider.is-collapsed .sidebar-filter { display: none; }
.sidebar-menu::-webkit-scrollbar { width: auto; height: auto; }
.sidebar-menu::-webkit-scrollbar-track { background: revert; }
.sidebar-menu::-webkit-scrollbar-thumb { background: revert; border: revert; background-clip: revert; border-radius: revert; }

.app-main { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: var(--app-viewport-block-size); background: var(--bg); }
/* 展示信息模块：嵌入页的高度和外边距由 Console 提供。 */
.app-shell.is-embedded, .app-shell.is-embedded .app-main { min-height: 0; width: 100%; }
.app-shell.is-embedded .layout-content { max-width: none; padding: 0; }
/* 顶栏：透明磨砂直接模糊背景，原控件、品牌区及菜单表面独立。 */
.layout-header {
  --topbar-surface: transparent;
  /* Dashboard chrome is nested beside the sidebar; keep it inside .app-main.
     A viewport width here hides the right-side account controls whenever the
     document has a scrollbar or Naive UI temporarily locks the page. */
  width: 100%; max-width: 100%;
  /* 顶栏：操作列按真实内容占宽，搜索列可收缩，避免按钮侵入输入框。 */
  height: var(--app-header-total-height); display: grid; grid-template-columns: minmax(120px, 1fr) minmax(0, 400px) max-content;
  align-items: center; gap: 16px; padding: var(--shell-safe-top) 24px 0;
  background: var(--topbar-surface);
  /* 顶栏分界线：与页面一级布局使用同一中性边线。 */
  border-bottom: 1px solid var(--topbar-divider);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
  /* The menu panel must sit above the fixed page scrollbar stacking context. */
  position: sticky; top: 0; z-index: 130;
  transition: background-color .24s cubic-bezier(.4, 0, .6, 1), border-color .24s cubic-bezier(.4, 0, .6, 1);
}
.layout-header.is-scrolled,
.app-sider .sidebar-brand.is-scrolled,
.mobile-sidebar .sidebar-brand.is-scrolled {
  background: var(--topbar-surface);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
}
.layout-header.is-menu-open,
.app-sider .sidebar-brand.is-menu-open,
.mobile-sidebar .sidebar-brand.is-menu-open {
  background: var(--topbar-surface);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
}
@supports (backdrop-filter: initial) {
  .layout-header, .app-sider .sidebar-brand, .mobile-sidebar .sidebar-brand { background: var(--topbar-surface); }
}
.header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.header-title { font-weight: 650; font-size: 16px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* 填写框 */
.header-search { position: relative; width: min(100%, 400px); min-width: 0; justify-self: center; }
.header-search-icon { position: absolute; left: 13px; top: 50%; z-index: 2; transform: translateY(-50%); color: var(--text-2); pointer-events: none; }
.header-search kbd {
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%); pointer-events: none;
  padding: 1px 6px; border: 1px solid var(--border); border-bottom-color: var(--border-strong);
  border-radius: var(--r); background: var(--bg-subtle); color: var(--text-3); font: 10px/16px var(--ff);
}
.header-right { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-shrink: 0; }
/* 账户头像图标：保留独立的方形底，不参与触发器背景切换。 */
.account-button .user-avatar { border-radius: 8px !important; }
.user-avatar {
  width: 27px; height: 27px; flex: 0 0 27px; box-sizing: border-box; display: inline-grid; place-items: center; border-radius: 8px !important;
  background: var(--bg-soft);
  color: var(--text-2); border: 1px solid var(--border);
  box-shadow: none;
}
.user-avatar svg { width: 16px; height: 16px; display: block; }
.app-shell.mobile .account-button { width: 34px; padding: 3px !important; }
/* 悬浮下拉菜单：窄屏账户只显示头像，箭头不占用图标按钮空间。 */
.app-shell.mobile .account-button :deep(.topbar-trigger-chevron) { display: none; }
.icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 42px; height: 42px; flex: 0 0 42px; padding: 10px;
  border: 0; border-radius: 8px; background: transparent;
  color: var(--text-3); cursor: pointer;
  transition: color .16s ease, background-color .16s ease, box-shadow .16s ease, transform .12s ease;
}
.app-header-menu-toggle {
  background: transparent;
  color: #000;
  box-shadow: none;
  transition: color var(--button-hover-duration) var(--button-hover-easing);
}
.app-header-menu-toggle:active { color: var(--text-2); }
@media (hover: hover) {
  .app-header-menu-toggle:hover { color: var(--text-2); }
}
@media (pointer: coarse) {
  .app-header-menu-toggle { width: 44px; height: 44px; flex-basis: 44px; }
}
.app-header-menu-toggle:focus-visible { outline: 2px solid var(--control-ink); outline-offset: 2px; }
.app-header-menu-toggle-icon { display: block; width: 22px; height: 22px; flex: 0 0 22px; }

/* 展示信息模块：响应式以实际正文宽度判断，外层侧栏与顶栏几何保持。 */
.layout-content { container: qingzhou-content / inline-size; flex: 1; padding: 22px 28px 40px; max-width: 1360px; margin: 0 auto; width: 100%; box-sizing: border-box; }
.route-page-shell { animation: none; }

/* 移动端 */
.app-shell.mobile .layout-header { display: flex; justify-content: space-between; width: 100%; max-width: 100%; padding: var(--shell-safe-top) 12px 0; }
.app-shell.mobile:not(.is-embedded) .layout-content { padding: 14px 12px; }

/* 分组标签样式 */
:deep(.menu-group-label) {
  font-size: 13px; font-weight: 600; color: var(--sidebar-muted);
  letter-spacing: 0; text-transform: uppercase; opacity: 1;
}
:deep(.n-menu-item-group-title) {
  margin-top: 12px; padding: 0 12px 4px !important;
  font-size: 11px; font-weight: 500; letter-spacing: .05em;
  text-transform: uppercase; color: var(--sidebar-muted) !important; opacity: 1;
}
:deep(.n-menu) { width: 100%; min-width: 0; max-width: 100%; overflow: hidden; contain: inline-size; background: transparent !important; color: var(--sidebar-fg); font-size: 13px; }
:deep(.n-menu-item) { width: 100%; min-width: 0; max-width: 100%; height: 32px !important; margin: 0 0 2px; overflow: hidden; }
:deep(.n-menu-item-content) {
  box-sizing: border-box; display: grid; grid-template-columns: 24px minmax(0,1fr) 16px; width: 100%; min-width: 0; max-width: 100%; min-height: 32px !important; height: 32px !important; margin: 0; padding: 6px 12px !important;
  position: relative; z-index: 0; overflow: hidden;
  border-radius: 8px !important; color: var(--sidebar-muted); font-size: 13px; font-weight: 500; line-height: 20px;
  transition: color .15s ease, background-color .15s ease, outline-color .15s ease !important;
}
:deep(.n-menu-item-content::before) {
  left: 0 !important; right: 0 !important; top: 0 !important; bottom: 0 !important; border-radius: 8px !important; background: transparent !important;
}
:deep(.n-menu-item-content:hover), :deep(.n-menu-item-content--selected) { background: transparent !important; }
:deep(.n-menu-item-content:hover::before) { background: var(--sidebar-hover) !important; }
:deep(.n-menu-item-content--selected::before), :deep(.n-menu-item-content--child-active::before) { background: var(--sidebar-selected) !important; }
:deep(.n-menu-item-content:hover .n-menu-item-content-header),
:deep(.n-menu-item-content--selected .n-menu-item-content-header),
:deep(.n-menu-item-content--child-active .n-menu-item-content-header) {
  color: var(--sidebar-fg) !important;
}
:deep(.n-menu-item-content--selected .n-menu-item-content-header),
:deep(.n-menu-item-content--child-active .n-menu-item-content-header) { font-weight: 600; }
:deep(.n-menu-item-content:focus-visible) { outline: 2px solid var(--sidebar-ring); outline-offset: -2px; }
:deep(.n-menu-item-content--selected::after) { display: none; }
:deep(.n-menu-item-content-header),
:deep(.n-menu-item-content__icon),
:deep(.n-menu-item-content__arrow) { position: relative; z-index: 2; }
:deep(.n-menu-item-content .n-menu-item-content__icon) { width: 16px !important; height: 16px !important; margin-right: 8px !important; color: var(--sidebar-muted); font-size: 16px !important; }
:deep(.n-menu-item-content--selected .n-menu-item-content__icon),
:deep(.n-menu-item-content--child-active .n-menu-item-content__icon) { color: var(--svg-accent) !important; }
:deep(.n-menu-item-content--selected .n-menu-item-content__icon .n-icon),
:deep(.n-menu-item-content--child-active .n-menu-item-content__icon .n-icon) { color: var(--svg-accent) !important; }
:deep(.n-menu-item-content--selected .n-menu-item-content__icon .n-icon svg),
:deep(.n-menu-item-content--child-active .n-menu-item-content__icon .n-icon svg) { color: var(--svg-accent) !important; }
:deep(.n-menu-item-content-header) { min-width: 0; max-width: 100%; overflow: hidden; overflow-wrap: anywhere; white-space: normal; text-overflow: ellipsis; }
:deep(.n-menu-item-content__arrow) {
  display: inline-flex; align-items: center; justify-content: center; align-self: center; justify-self: center; width: 16px; height: 20px; margin: 0; color: var(--sidebar-muted); opacity: .5; transform: rotate(-90deg) !important; transform-origin: center;
  transition: transform .25s cubic-bezier(.87, 0, .13, 1), color .25s cubic-bezier(.87, 0, .13, 1) !important;
}
/* 侧边栏：单列优先于全局三列网格，SVG水平/垂直居中，隐藏文字不占列。 */
.app-sider.is-collapsed :deep(.n-menu-item-content) { grid-template-columns: minmax(0, 1fr) !important; place-items: center; padding: 6px 0 !important; }
.app-sider.is-collapsed :deep(.n-menu-item-content-header) {
  position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important;
  overflow: hidden !important; clip: rect(0, 0, 0, 0) !important; white-space: nowrap !important; border: 0 !important;
}
.app-sider.is-collapsed :deep(.n-menu-item-content__arrow) { display: none !important; }
/* 侧边栏 / 菜单归类级别：折叠分组标题以4px圆点居中占位，SVG和分组中心线一致。 */
:deep(.menu-group-dot) { display: none; }
.app-sider.is-collapsed :deep(.n-menu-item-group-title) { display: flex; align-items: center; justify-content: center; height: 16px; min-height: 16px; margin: 6px 0 2px !important; padding: 0 !important; overflow: hidden; opacity: 1; }
.app-sider.is-collapsed :deep(.menu-group-label) { display: flex; align-items: center; justify-content: center; }
.app-sider.is-collapsed :deep(.menu-group-text) { display: none; }
.app-sider.is-collapsed :deep(.menu-group-dot) { display: block; width: 4px; height: 4px; border-radius: 50% !important; background: var(--sidebar-muted); }
.app-sider.is-collapsed :deep(.n-menu-item-content .n-menu-item-content__icon) { margin: 0 !important; }
/* 侧边栏 / 菜单归类级别：收起时立即移除子树，关闭动画中的二、三级 SVG 也不能进入图标轨道。 */
.app-sider.is-collapsed :deep(.n-submenu-children) { display: none !important; }
:deep(.n-submenu[aria-expanded="false"] > .n-menu-item > .n-menu-item-content .n-menu-item-content__arrow) { transform: rotate(-90deg) !important; }
:deep(.n-submenu[aria-expanded="true"] > .n-menu-item > .n-menu-item-content .n-menu-item-content__arrow) { transform: rotate(0deg) !important; }
/* 侧边栏：原12px底距已是安全余量的一部分；按较大值预留，并只在容不下32px按钮和8px顶距时增高。 */
.sidebar-footer {
  --footer-clearance: max(12px, var(--shell-safe-bottom));
  --footer-block-size: max(64px, calc(41px + var(--footer-clearance)));
  flex: 0 0 var(--footer-block-size);
  box-sizing: border-box;
  block-size: var(--footer-block-size);
  padding-block: calc(var(--footer-block-size) - var(--footer-clearance) - 33px) var(--footer-clearance);
  padding-inline: var(--sidebar-inline-inset);
  border-top: 1px solid var(--sidebar-border);
}
.app-sider.is-collapsed .sidebar-footer { padding-inline: 8px; }
.sidebar-collapse-button {
  position: relative; display: flex; align-items: center; justify-content: flex-start; gap: 8px; width: 100%; min-width: 0; height: 32px; padding: 0 12px;
  border: 0; border-radius: 8px; background: transparent; color: var(--sidebar-muted); font: 500 13px/20px var(--ff); text-align: left; cursor: pointer;
  transition: color .15s ease, background-color .15s ease, outline-color .15s ease;
}
.sidebar-collapse-button:hover { background: var(--sidebar-hover); color: var(--sidebar-fg); }
.sidebar-collapse-button:focus-visible { outline: 2px solid var(--sidebar-ring); outline-offset: -2px; }
.sidebar-collapse-mark { display: inline-flex; align-items: center; flex: 0 0 18px; width: 18px; height: 20px; }
.sidebar-collapse-mark :deep(.n-icon + .n-icon) { margin-left: -8px; }
/* 侧边栏 / 组件绘制动画：文字脱离按钮布局，避免整栏收起时挤动图标。 */
.sidebar-footer-label { position: absolute; inset-inline-start: 38px; white-space: nowrap; pointer-events: none; }
.sidebar-footer-label :deep(.sidebar-footer-motion-label) { display: block; }
.app-sider.is-collapsed .sidebar-collapse-button { justify-content: center; padding: 0; }
:deep(.n-drawer) {
  border-right: 0;
  border-radius: 0 !important;
  box-shadow: none !important;
}
:deep(.n-drawer-content) {
  background: var(--bg);
  border-radius: 0 !important;
}

/* 侧边栏：移动 Drawer 被 Teleport 到 body，使用全局类保持与桌面侧边栏一致。 */
:global(.mobile-sidebar-drawer-root) {
  height: var(--shell-visual-height, auto) !important;
  max-height: none !important;
  top: var(--shell-visual-top, 0px) !important;
  bottom: 0 !important;
  width: calc(300px + var(--shell-safe-left)) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
:global(.mobile-sidebar-drawer) {
  width: calc(300px + var(--shell-safe-left)) !important;
  height: 100% !important;
  overflow: hidden !important;
  border-right: 0;
  border-radius: 0 !important;
  background: var(--bg);
}
:global(.mobile-sidebar-drawer .n-drawer-content) {
  height: 100% !important;
  background: var(--bg);
  border-radius: 0 !important;
}
/* 侧边栏：抽屉传送到 body 后仍保持直角。 */
:global(.mobile-sidebar-drawer-root .n-drawer-body),
:global(.mobile-sidebar-drawer-root .n-drawer-body-content-wrapper),
:global(.mobile-sidebar-drawer-root .sidebar-surface) { border-radius: 0 !important; }
/* 侧边栏：抽屉包装不建立第二个滚动区，滚动由sidebar-menu承接。 */
:global(.mobile-sidebar-drawer-root .n-drawer-body) { overflow: hidden !important; }
:global(.mobile-sidebar-drawer .n-drawer-body-content-wrapper) {
  height: 100% !important;
  overflow: hidden !important;
  padding: 0 !important;
}
:global(.mobile-sidebar-drawer .mobile-sidebar) {
  width: 100% !important;
  height: 100% !important;
  padding-inline-start: var(--shell-safe-left);
}
/* 侧边栏 / 组件绘制动画：减少动态时同步切换栏宽与正文起点。 */
@media (prefers-reduced-motion: reduce) {
  .app-shell.touch-desktop .app-main { transition: none; }
}
@media (max-width: 1080px) {
  .layout-header { grid-template-columns: minmax(120px, 1fr) minmax(0, 360px) max-content; gap: 12px; }
}

/* 顶栏：无背景滤镜支持时保留可读后备面。 */
@supports not ((backdrop-filter: blur(22px)) or (-webkit-backdrop-filter: blur(22px))) {
  .layout-header { --topbar-surface: var(--topbar-scrim-background-fallback); }
}
</style>
