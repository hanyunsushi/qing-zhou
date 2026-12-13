import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const layout = readFileSync(new URL('../src/components/DashboardLayout.vue', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8')

test('desktop brand and topbar share a stable height and divider', () => {
  assert.match(css, /--app-header-height: 64px;/)
  assert.match(css, /--app-header-total-height: calc\(var\(--app-header-height\) \+ var\(--shell-safe-top\)\);/)
  const brand = layout.match(/\.app-sider \.sidebar-brand,\s*\.mobile-sidebar \.sidebar-brand \{([^}]+)\}/)?.[1]
  const header = layout.match(/^\.layout-header \{([^}]+)\}/m)?.[1]
  assert.ok(brand)
  assert.ok(header)
  assert.match(brand, /box-sizing: border-box;/)
  assert.match(brand, /flex: 0 0 var\(--app-header-total-height\);/)
  for (const rule of [brand, header]) {
    assert.match(rule, /height: var\(--app-header-total-height\);/)
    assert.match(rule, /border-bottom: 1px solid var\(--topbar-divider\);/)
  }
})

test('desktop brand and topbar share glass material and state selectors', () => {
  const brand = layout.match(/\.app-sider \.sidebar-brand,\s*\.mobile-sidebar \.sidebar-brand \{([^}]+)\}/)?.[1]
  assert.ok(brand)
  assert.match(brand, /background: var\(--topbar-surface\);/)
  assert.match(brand, /backdrop-filter: var\(--topbar-backdrop-filter\);/)
  assert.match(layout, /\.layout-header\.is-scrolled,[\s\S]*?\.app-sider \.sidebar-brand\.is-scrolled/)
  assert.match(layout, /\.layout-header\.is-menu-open,[\s\S]*?\.app-sider \.sidebar-brand\.is-menu-open/)
  assert.match(layout, /<router-link class="sidebar-brand" :class="\{ 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null \}"/)
})

test('mobile brand uses the portrait sidebar material, divider and scroll state', () => {
  assert.match(layout, /\.app-sider \.sidebar-brand,\s*\.mobile-sidebar \.sidebar-brand \{[^}]*border-bottom: 1px solid var\(--topbar-divider\);/)
  assert.match(layout, /\.app-sider \.sidebar-brand\.is-scrolled,\s*\.mobile-sidebar \.sidebar-brand\.is-scrolled/)
  assert.match(layout, /\.app-sider \.sidebar-brand\.is-menu-open,\s*\.mobile-sidebar \.sidebar-brand\.is-menu-open/)
  assert.match(layout, /class="sidebar-brand" :class="\{ 'is-scrolled': isScrolled, 'is-menu-open': openMenu !== null \}" to="\/" @click="drawerShow = false"/)
})
