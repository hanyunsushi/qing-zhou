import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'

const source = readFileSync(new URL('../src/components/TopbarHoverMenu.vue', import.meta.url), 'utf8')
const transpile = script => ts.transpileModule(script, { compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText.replace(/^export \{\};?$/gm, '')
const placement = readFileSync(new URL('../src/utils/floating-placement.ts', import.meta.url), 'utf8')
const script = parse(source).descriptor.scriptSetup.content.replace(/^import .*$/gm, '')
const compiled = transpile((placement + '\n' + script).replace(/^export /gm, ''))
class NodeStub {}

function fixture(splitLabel = '点击下拉') {
  const props = { options: [{ key: 'export', label: '导出配置' }], hoverOptions: [{ key: 'compute', label: '计算服务' }], open: false, splitLabel }
  const watchers = [], events = [], listeners = new Map()
  const target = prefix => ({
    addEventListener: (name, fn) => listeners.set(`${prefix}:${name}`, fn),
    removeEventListener: name => listeners.delete(`${prefix}:${name}`),
  })
  const measure = src => typeof src === 'function' ? src() : src.value
  function flush() {
    for (const watcher of watchers) {
      const values = watcher.sources.map(measure)
      if (values.every((value, i) => value === watcher.values[i])) continue
      watcher.cleanup?.()
      const previous = watcher.values
      watcher.values = values
      watcher.callback(watcher.multi ? values : values[0], watcher.multi ? previous : previous[0], cleanup => { watcher.cleanup = cleanup })
    }
  }
  const viewport = { width: 1167, height: 650, offsetLeft: 0, offsetTop: 0, ...target('visual') }
  const model = runInNewContext(compiled + '\n({handleTriggerEnter,handleTriggerClick,handleEscape,openSplitHover,toggleSplitClick,handlePointerLeave,handleFocusOut,handleOutsidePointer,closeMenu,selectOption,splitMode,rootRef,panelRef,contentRef,panelStyle,positionPanel,menuOptions,activated})', {
    defineProps: () => props, withDefaults: p => p,
    defineEmits: () => (event, key) => {
      events.push([event, key])
      if (event === 'open' || event === 'close') {
        props.open = event === 'open'
        flush()
      }
    },
    ref: value => ({ value }), computed: get => ({ get value() { return get() } }),
    watch: (source, callback) => {
      const multi = Array.isArray(source), sources = multi ? source : [source]
      watchers.push({ multi, sources, callback, values: sources.map(measure) })
    },
    Node: NodeStub,
    ResizeObserver: class { observe() {} disconnect() {} },
    window: { ...target('window'), visualViewport: viewport, requestAnimationFrame: () => 1, cancelAnimationFrame() {} },
    document: target('document'),
  })
  return { ...model, props, events, listeners, viewport, closeFromParent: () => { props.open = false; flush() } }
}

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height })
function mountPanel(menu, anchor, regions = {}, height = 200) {
  menu.rootRef.value = { getBoundingClientRect: () => anchor, querySelector: key => ({ getBoundingClientRect: () => regions[key] }) }
  menu.panelRef.value = { contains: () => false, style: {setProperty() {}}, getBoundingClientRect: () => ({ width: 160 }), offsetHeight: 202, clientHeight: 200 }
  menu.contentRef.value = { scrollHeight: height }
}

test('left hover opens, right/root hover does not; leaving hover closes', () => {
  const menu = fixture()
  menu.handleTriggerEnter({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
  menu.openSplitHover({ pointerType: 'mouse' })
  assert.equal(menu.props.open, true)
  assert.equal(menu.splitMode.value, 'hover')
  const bridge = new NodeStub()
  menu.rootRef.value = { contains: target => target === bridge }
  menu.handlePointerLeave({ relatedTarget: bridge })
  assert.equal(menu.props.open, true, 'returning through the menu bridge stays inside the hover boundary')
  menu.handlePointerLeave({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
})

test('right click pins its own menu and toggles closed without root hover or focus reopening', () => {
  const menu = fixture()
  menu.toggleSplitClick()
  assert.equal(menu.props.open, true)
  menu.handlePointerLeave({pointerType: 'mouse'})
  menu.handleTriggerEnter({pointerType: 'mouse'})
  assert.equal(menu.splitMode.value, 'click')
  menu.toggleSplitClick()
  menu.handleTriggerEnter({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
})

test('the two sides switch distinct option sets in both directions without stacking menus', () => {
  const menu = fixture()
  menu.openSplitHover()
  assert.equal(menu.menuOptions.value, menu.props.hoverOptions)
  menu.toggleSplitClick()
  assert.equal(menu.menuOptions.value, menu.props.options)
  assert.equal(menu.props.open, true)
  menu.openSplitHover({ pointerType: 'mouse' })
  assert.equal(menu.menuOptions.value, menu.props.hoverOptions)
  assert.equal(menu.splitMode.value, 'hover')
  menu.handlePointerLeave({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
})

test('each menu anchors to its own trigger region while preserving the panel gap', () => {
  const menu = fixture()
  mountPanel(menu, rect(300, 40, 124.5, 32), {
    '.topbar-split-label': rect(300, 40, 88, 32),
    '.topbar-split-toggle': rect(388.5, 40, 36, 32),
  })
  menu.openSplitHover()
  menu.positionPanel()
  assert.equal(menu.panelStyle.value['--topbar-menu-left'], '-36px')
  menu.toggleSplitClick()
  menu.positionPanel()
  assert.equal(menu.panelStyle.value['--topbar-menu-left'], '26.5px')
  assert.equal(menu.panelStyle.value['--topbar-menu-top'], '40px')
})

test('mutual-parent closure clears the selected submenu and ordinary menus do not use hoverOptions', () => {
  const menu = fixture()
  menu.openSplitHover()
  menu.toggleSplitClick()
  assert.equal(menu.splitMode.value, 'click')
  menu.closeFromParent()
  assert.equal(menu.splitMode.value, null)
  menu.openSplitHover()
  menu.handlePointerLeave({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
  const ordinary = fixture('')
  ordinary.openSplitHover()
  assert.equal(ordinary.menuOptions.value, ordinary.props.options)
})

test('touch does not hover-open; tap/keyboard fallback opens and outside/Escape/focus-out close', () => {
  const menu = fixture(), inside = {}
  menu.rootRef.value = { contains: node => node === inside }
  menu.openSplitHover({ type: 'pointerenter', pointerType: 'touch' })
  assert.equal(menu.props.open, false)
  menu.openSplitHover({ type: 'click', pointerType: 'touch' })
  assert.equal(menu.props.open, true)
  menu.handleOutsidePointer({ target: inside })
  assert.equal(menu.props.open, true)
  menu.handleOutsidePointer({ target: {} })
  assert.equal(menu.props.open, false)
  menu.toggleSplitClick()
  menu.closeMenu()
  assert.equal(menu.props.open, false)
  menu.toggleSplitClick()
  menu.handleFocusOut({ relatedTarget: null })
  assert.equal(menu.props.open, false)
})

test('ordinary menus use hover or activation and only observe the viewport while open', () => {
  const menu = fixture('')
  mountPanel(menu, rect(100, 40, 50, 32))
  assert.equal(menu.listeners.size, 0)
  menu.handleTriggerEnter({pointerType: 'mouse'})
  assert.equal(menu.props.open, true)
  assert.equal(menu.activated.value, false)
  menu.handleTriggerClick({pointerType: 'mouse', detail: 1})
  assert.equal(menu.activated.value, true)
  assert.equal(menu.listeners.size, 5)
  menu.handlePointerLeave({pointerType: 'mouse'})
  assert.equal(menu.props.open, false)
  assert.equal(menu.activated.value, false)
  assert.equal(menu.listeners.size, 0)
  menu.selectOption('计算服务')
  assert.deepEqual(menu.events.at(-1), ['select', '计算服务'])
  menu.panelRef.value = null
  menu.handleTriggerEnter({pointerType: 'touch'})
  assert.equal(menu.props.open, false)
  menu.handleTriggerClick({pointerType: 'touch', detail: 1})
  assert.equal(menu.props.open, true)
  menu.handleTriggerClick({pointerType: 'touch', detail: 1})
  assert.equal(menu.props.open, false)
})

test('floating menu flips above its anchor and clamps inside the offset visual viewport', () => {
  const menu = fixture('')
  Object.assign(menu.viewport, {width: 400, height: 180, offsetLeft: 38, offsetTop: 70})
  mountPanel(menu, rect(395, 198, 38, 32), {}, 250)
  menu.handleTriggerEnter({pointerType: 'mouse'})
  assert.equal(menu.panelStyle.value['--topbar-menu-left'], '-125px')
  assert.equal(menu.panelStyle.value['--topbar-menu-top'], '-120px')
  assert.equal(menu.panelStyle.value['--topbar-menu-max-height'], '112px')
  assert.equal(menu.panelStyle.value['--topbar-menu-bridge-top'], '-8px')
})

test('split regions are sibling native buttons with keyboard focus and a single existing arrow', () => {
  const template = parse(source).descriptor.template.content
  assert.match(template, /class="topbar-split-label"[\s\S]*?@pointerenter="openSplitHover"[\s\S]*?@focus="openSplitHover"/)
  assert.match(template, /class="topbar-split-toggle"[\s\S]*?@click="toggleSplitClick"/)
  assert.match(template, /@keydown.esc="handleEscape"/)
  assert.match(template, /:aria-expanded="props.open && splitMode === 'hover'"/)
  assert.match(template, /:aria-expanded="props.open && splitMode === 'click'"/)
  assert.match(template, /'is-open': props.open && splitMode === 'click'/)
  assert.equal((template.match(/class="topbar-trigger-chevron"/g) || []).length, 1)
  assert.doesNotMatch(template, /<svg\b/)
})
