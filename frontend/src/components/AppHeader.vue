<template>
  <!-- 顶栏：直接复用原控件/菜单与回调，嵌入时只把内容挂到Host槽位。 -->
      <Teleport :to="topbarTarget || 'body'" :disabled="!topbarTarget">
      <component :is="topbarTarget ? 'div' : 'header'" v-if="!embedded || topbarTarget" :style="topbarTarget ? { display: 'contents' } : undefined" class="app-header" :class="[topbarTarget ? 'console-kreeproxy-surface console-original-header' : '', { 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null }]">
    <router-link v-if="!topbarTarget" class="header-left" to="/">
      <!-- 品牌标识：公共顶栏与其他页面侧栏复用同一品牌层级，保留顶栏原有位置。 -->
      <div class="logo"><BrandMark :size="40" /></div>
      <div class="brand-copy">
        <span class="brand-text">{{ config.config.site_name || 'Kreeproxy' }}</span>
        <span class="brand-caption">服务控制台</span>
      </div>
    </router-link>
    <div class="header-right">
      <template v-if="auth.isLoggedIn">
        <!-- 顶栏 / 普通按钮：有功能SVG时竖屏仅显示SVG，纯文字按钮保留文字；可访问名称与动作不变。 -->
        <n-button class="header-nav-trigger topbar-language-reference-trigger" aria-label="控制台" data-qz-hint="控制台" quaternary size="small" @click="router.push('/dashboard')">
          <template #icon><InterfaceIcon name="home" /></template>
          <span class="topbar-action-label">控制台</span>
        </n-button>
        <!-- 悬浮下拉菜单：管理入口与账户入口共用同一菜单圆角合同。 -->
        <TopbarHoverMenu v-if="auth.isAdmin" :open="openMenu === 'admin'" :options="adminMenu" @open="setMenuOpen('admin', true)" @close="setMenuOpen('admin', false)" @select="handleNav">
          <template #trigger="{ activated }">
            <n-button class="header-nav-trigger header-dropdown-trigger topbar-language-reference-trigger topbar-hover-trigger" aria-label="管理" quaternary size="small" :aria-expanded="openMenu === 'admin'" aria-haspopup="menu">
              <template #icon><InterfaceIcon name="settings" :filled="activated" /></template>
              <span class="topbar-action-label">管理</span>
              <span class="topbar-trigger-chevron" :class="{ 'is-open': openMenu === 'admin' }" aria-hidden="true" />
            </n-button>
          </template>
        </TopbarHoverMenu>
        <!-- 悬浮下拉菜单：账户入口与管理入口共用同一菜单圆角合同。 -->
        <TopbarHoverMenu :open="openMenu === 'account'" :options="userMenu" @open="setMenuOpen('account', true)" @close="setMenuOpen('account', false)" @select="handleNav">
          <template #trigger="{ activated }">
            <n-button class="header-nav-trigger header-dropdown-trigger topbar-language-reference-trigger topbar-account-trigger topbar-hover-trigger" aria-label="账户菜单" quaternary size="small" :aria-expanded="openMenu === 'account'" aria-haspopup="menu">
              <InterfaceIcon name="account" :filled="activated" class="topbar-account-icon" />
              <span class="account-name">{{ auth.user?.username }}</span>
              <span class="topbar-trigger-chevron" :class="{ 'is-open': openMenu === 'account' }" aria-hidden="true" />
            </n-button>
          </template>
        </TopbarHoverMenu>
      </template>
      <template v-else>
        <!-- 顶栏纯文本按钮：登录入口沿用公共顶栏触发器。 -->
        <n-button quaternary size="small" class="topbar-language-reference-trigger" @click="router.push('/login')">
          登录
        </n-button>
      </template>
    </div>

  </component>
      </Teleport>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import { qingzhouEmbeddedKey } from '@/runtime/runtime-keys'
const embedded = inject(qingzhouEmbeddedKey, false)
import { h } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NIcon } from 'naive-ui'
import InterfaceIcon from '@/components/InterfaceIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { useConfigStore } from '@/stores/config'
import BrandMark from './BrandMark.vue'
import TopbarHoverMenu from './TopbarHoverMenu.vue'
import { useMutualHoverMenu } from '@/utils/topbar-menu'
import { useTopbarScrollState } from '@/utils/topbar-glass'

import { useConsoleLogout, useConsoleHeader } from '@/runtime/console-actions'
const requestConsoleLogout = useConsoleLogout()
const topbarTarget = useConsoleHeader(() => '')
const router = useRouter()
const auth = useAuthStore()
const config = useConfigStore()
type HeaderMenu = 'admin' | 'account'
// 悬浮下拉菜单：共享一个打开状态，忽略旧菜单迟到的关闭事件，避免切换闪烁。
const { openMenu, setMenuOpen, closeMenu } = useMutualHoverMenu<HeaderMenu>()
const { isScrolled } = useTopbarScrollState()
// 悬浮下拉菜单：共享一个打开状态，忽略旧菜单迟到的关闭事件，避免切换闪烁。

const userMenu = [
  { label: '控制台', key: '/dashboard' },
  { label: '账户设置', key: '/account' },
  { type: 'divider', key: 'd1' },
  { label: '退出登录', key: '__logout', icon: () => h(InterfaceIcon, { name: 'logout' }) },
]

const adminMenu = [
  { label: '管理概览', key: '/admin' },
  { label: '用户管理', key: '/admin/users' },
  { label: '套餐管理', key: '/admin/packages' },
  { label: '节点管理', key: '/admin/nodes' },
  { label: 'sing-box', key: '/admin/singbox' },
  { label: '服务器', key: '/admin/servers' },
  { label: '监控', key: '/admin/monitor' },
  { label: '订单', key: '/admin/orders' },
  { label: '系统设置', key: '/admin/settings' },
]

function handleNav(key: string) {
  closeMenu()
  if (key === '__logout') {
    if (requestConsoleLogout()) return
    auth.logout()
    router.push('/')
  } else {
    router.push(key)
  }
}

</script>

<style scoped>
/* 顶栏：透明磨砂直接模糊背景，原控件、品牌区及菜单表面独立。 */
.app-header {
  --topbar-surface: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  /* Apple globalnav uses width:100% of its containing block.  This header is
     mounted in the public page shell, so viewport width would overshoot when
     the document reserves a native scrollbar or a modal locks scrolling. */
  width: 100%;
  max-width: 100%;
  /* 公共顶栏品牌与登录后侧栏共用 16px 左侧内容轨道。 */
  padding: 0 clamp(16px, 4vw, 48px) 0 16px;
  background: var(--topbar-surface);
  border-bottom: 1px solid var(--topbar-divider);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
  position: sticky;
  top: 0;
  /* Keep the header stacking context above the fixed page scrollbar so the
     right-aligned hover menu remains opaque across the rail. */
  z-index: 130;
  transition: background-color .24s cubic-bezier(.4, 0, .6, 1), border-color .24s cubic-bezier(.4, 0, .6, 1);
}
.app-header.is-scrolled {
  background: var(--topbar-surface);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
}
.app-header.is-menu-open {
  background: var(--topbar-surface);
  backdrop-filter: var(--topbar-backdrop-filter);
  -webkit-backdrop-filter: var(--topbar-backdrop-filter);
}
@supports (backdrop-filter: initial) {
  .app-header { background: var(--topbar-surface); }
}
/* 品牌标识：保留可导航首页的键盘焦点和原生链接行为。 */
.header-left, .header-left:hover, .header-left:focus-visible { color: var(--text); text-decoration: none; }
.header-left { min-width: 0; display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; }
.logo {
  width: 40px; height: 40px; display: grid; place-items: center; border-radius: 8px; flex-shrink: 0;
}
.brand-copy { min-width: 0; display: flex; flex-direction: column; line-height: 20px; }
.brand-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: var(--ff-heading); font-size: 16px; line-height: 20px; font-weight: 500; letter-spacing: 0; color: var(--text); }
.brand-caption { margin-top: 2px; color: var(--text-3); font-size: 12px; line-height: 16px; font-weight: 400; letter-spacing: 0; }
.header-right { display: flex; align-items: center; gap: 8px; }
@media (max-width: 640px) {
  .app-header { width: 100%; max-width: 100%; padding: 0 12px 0 16px; }
  .header-right { gap: 2px; }
}


/* 顶栏：独立站安装模式避让状态栏，宿主顶栏不增加第二份安全区。 */
header.app-header {
  height: var(--app-header-total-height);
  padding-block-start: var(--shell-safe-top);
  padding-inline-start: calc(16px + var(--shell-safe-left));
  padding-inline-end: calc(clamp(16px, 4vw, 48px) + var(--shell-safe-right));
}
@media (max-width: 640px) {
  header.app-header { padding-inline-end: calc(12px + var(--shell-safe-right)); }
}
/* 顶栏：无背景滤镜支持时保留可读后备面。 */
@supports not ((backdrop-filter: blur(22px)) or (-webkit-backdrop-filter: blur(22px))) {
  .app-header { --topbar-surface: var(--topbar-scrim-background-fallback); }
}
</style>
