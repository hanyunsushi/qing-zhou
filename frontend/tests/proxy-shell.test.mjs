import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { ref } from 'vue'

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
function load(file, context = {}) {
  const code = ts.transpileModule(read(file), { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
  } }).outputText
  const exports = {}
  runInNewContext(code, { exports, ...context })
  return exports
}
const geometry = load('utils/shell-viewport.ts')
const versions = load('utils/project-version.ts')
const layout = load('utils/sidebar-motion.ts')

test('VisualViewport ignores document scroll, pinch zoom and samples from the previous orientation', () => {
  const vv = { width: 932, height: 400, offsetTop: 10, pageTop: 920, scale: 1 }
  const bounds = geometry.shellVisualViewport(vv, 932, 430)
  assert.deepEqual({ ...bounds }, { top: 10, height: 400, bottomGap: 20 })
  assert.equal(geometry.shellVisualViewport(vv, 430, 932), null)
  assert.equal(geometry.shellVisualViewport({ ...vv, scale: 2 }, 932, 430), null)
  assert.equal(geometry.shellVisualViewport({ ...vv, height: 0 }, 932, 430), null)
})

function viewport(embedded) {
  const styles = new Map(), classes = new Set(), frames = new Map()
  const root = { clientWidth: 932, clientHeight: 430, classList: {
    contains: key => classes.has(key), add: key => classes.add(key), remove: key => classes.delete(key),
  }, style: {
    getPropertyValue: key => styles.get(key), setProperty: (key, value) => styles.set(key, value), removeProperty: key => styles.delete(key),
  } }
  const mobile = Object.assign(new EventTarget(), { matches: false })
  const visualViewport = Object.assign(new EventTarget(), { width: 932, height: 420, offsetTop: 10, scale: 1 })
  const win = Object.assign(new EventTarget(), {
    visualViewport, matchMedia: q => q.includes('max-width') ? mobile : Object.assign(new EventTarget(), { matches: false }),
  })
  let mount, unmount
  const vue = { ref, onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn } }
  const shell = load('composables/useShellViewport.ts', {
    require: id => id === 'vue' ? vue : geometry,
    window: win, navigator: { standalone: true, maxTouchPoints: 5 }, document: { documentElement: root },
    requestAnimationFrame: fn => { frames.set(1, fn); return 1 }, cancelAnimationFrame: key => frames.delete(key),
  }).useShellViewport(embedded)
  mount()
  function tick() {
    const scheduled = [...frames.values()]
    frames.clear()
    for (const fn of scheduled) fn()
  }
  return { root, win, styles, classes, frames, mobile, shell, unmount, tick }
}

test('standalone rotation clears stale pixels and disposes queued listeners and frames', () => {
  const v = viewport(false)
  assert.equal(v.shell.touchDesktop.value, true)
  assert.equal(v.styles.get('--shell-visual-height'), '420px')
  assert.ok(v.classes.has('standalone-web-app'))
  v.root.clientWidth = 430
  v.root.clientHeight = 932
  v.mobile.matches = true
  v.win.dispatchEvent(new Event('orientationchange'))
  v.tick()
  assert.equal(v.styles.size, 0)
  assert.equal(v.shell.touchDesktop.value, false)
  Object.assign(v.win.visualViewport, { width: 430, height: 900 })
  v.win.visualViewport.dispatchEvent(new Event('resize'))
  v.tick()
  assert.equal(v.styles.get('--shell-visual-bottom-gap'), '22px')
  v.shell.drawerShow.value = true
  v.mobile.matches = false
  v.mobile.dispatchEvent(new Event('change'))
  v.tick()
  assert.equal(v.shell.drawerShow.value, false)
  v.win.dispatchEvent(new Event('pageshow'))
  v.unmount()
  v.win.visualViewport.dispatchEvent(new Event('resize'))
  v.win.dispatchEvent(new Event('resize'))
  assert.equal(v.styles.size + v.frames.size + v.classes.size, 0)
})

test('embedded shell leaves host viewport geometry and standalone marker alone', () => {
  const v = viewport(true)
  assert.equal(v.styles.size + v.classes.size, 0)
  v.styles.set('--shell-visual-height', '430px')
  v.classes.add('standalone-web-app')
  v.win.dispatchEvent(new Event('resize'))
  v.tick()
  v.unmount()
  assert.equal(v.styles.get('--shell-visual-height'), '430px')
  assert.equal(v.classes.size, 1)
})

test('sidebar animation tracks disclosure and visible rows independently of active route and label', () => {
  const rows = [{ key: 'admin', children: [{ key: '/admin/nodes' }] }]
  const key = layout.sidebarRowLayoutKey(rows, ['admin'], false)
  assert.notEqual(key, layout.sidebarRowLayoutKey(rows, [], false))
  assert.notEqual(key, layout.sidebarRowLayoutKey(rows, ['admin'], true))
  rows[0].children[0].label = '节点管理'
  rows[0].children[0].active = true
  assert.equal(key, layout.sidebarRowLayoutKey(rows, ['admin'], false))
  rows[0].children[0].show = false
  assert.notEqual(key, layout.sidebarRowLayoutKey(rows, ['admin'], false))
})

test('real project version and update badge survive failed checks until confirmed current or changed', () => {
  const initial = versions.mergeProjectVersion(undefined, ' ')
  assert.equal(initial.version, undefined)
  const update = versions.mergeProjectVersion(initial, 'v1', { state: 'available', latest: 'v2' })
  const checking = versions.mergeProjectVersion(update, undefined, { state: 'checking' })
  const failed = versions.mergeProjectVersion(checking, undefined, { state: 'error' })
  assert.equal(failed.version, 'v1')
  assert.equal(failed.available, true)
  assert.equal(versions.mergeProjectVersion(failed, 'v2').available, false)
  assert.equal(versions.mergeProjectVersion(failed, undefined, { state: 'current' }).available, false)
})
