import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { computed, nextTick, ref, watch } from 'vue'
import { parse } from '@vue/compiler-sfc'
import ts from 'typescript'

const src = new URL('../src/', import.meta.url)
const read = path => readFileSync(new URL(path, src), 'utf8')
const setup = parse(read('components/MenuSelect.vue')).descriptor.scriptSetup.content
const script = ts.transpileModule(setup.replace(/^import .*$/gm, ''), {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None },
}).outputText

function select(props, initial) {
  const model = ref(initial), calls = []
  const api = runInNewContext(script + '\n;({open, active, show, close, choose, filter, tags, items, clear, keydown})', {
    ref, watch, computed, nextTick, useId: () => 'fixture', defineModel: () => model,
    defineProps: () => props, withDefaults: (props, defaults) => ({ ...defaults, ...props }),
    defineEmits: () => (...args) => calls.push(args),
  })
  const press = (key, isComposing = false) => api.keydown({ key, isComposing, stopPropagation() {}, preventDefault() {} })
  return { ...api, model, calls, press }
}

test('keyboard skips disabled options and preserves zero, empty string and clear as distinct values', () => {
  const options = [{ label: '无', value: 0 }, { label: '不可选', value: 1, disabled: true },
    { type: 'group', label: '本机', children: [{ label: '默认', value: '' }] }]
  const s = select({ options, clearable: true }, 0)
  s.show()
  assert.equal(s.active.value, 0)
  s.press('ArrowDown')
  assert.equal(s.active.value, 2)
  assert.equal(s.items.value[2].group, '本机')
  s.press('Enter')
  assert.equal(s.model.value, '')
  assert.equal(s.tags.value[0].text, '默认')
  s.press('Home')
  s.press(' ')
  assert.equal(s.model.value, 0)
  s.clear()
  assert.equal(s.model.value, null)
})

test('remote multiple search retains members, filter and tag limit, ignores IME confirmation', async () => {
  const options = [{ label: '旧成员', value: 1 }, { label: '新增', value: 2 }]
  const s = select({ options, remote: true, filterable: true, multiple: true, clearFilterAfterSelect: false, maxTagCount: 1 }, [1])
  s.filter('新增')
  await nextTick()
  assert.deepEqual(s.calls, [['search', '新增']])
  s.press('Enter', true)
  assert.deepEqual([...s.model.value], [1])
  s.press('Enter')
  assert.deepEqual([...s.model.value], [1, 2])
  assert.equal(s.tags.value.length, 1)
  assert.equal(s.items.value.length, 1)
  s.press('Escape')
  assert.equal(s.open.value, false)
  assert.equal(s.items.value.length, 2)
  s.clear()
  assert.deepEqual([...s.model.value], [])
})

test('action menus dispatch once and cannot activate a disabled or loading trigger', () => {
  const options = [{ label: '操作', value: 123 }]
  for (const flags of [{ disabled: true }, { loading: true }, {}]) {
    const s = select({ options, action: '更多', ...flags })
    s.press('Enter')
    s.press('Enter')
    assert.deepEqual(s.calls, flags.loading || flags.disabled ? [] : [['pick', 123]])
    assert.equal(s.open.value, false)
  }
})

test('Vue pages use the custom anchored panels and keep headings separate from hover hints', () => {
  for (const path of readdirSync(src, { recursive: true }).filter(name => name.endsWith('.vue'))) {
    function visit(node) {
      if (node.tag) {
        assert.doesNotMatch(node.tag, /^(?:select|n-?(?:select|dropdown|popselect|auto-?complete|tooltip|popover))$/i, path)
        if (['span', 'div', 'b', 'button', 'n-button', 'n-tag'].includes(node.tag)) {
          assert.ok(!node.props.some(p => (p.arg?.content || p.name) === 'title'), path)
        }
      }
      node.children?.forEach?.(visit)
    }
    const ast = parse(read(path)).descriptor.template?.ast
    if (ast) visit(ast)
  }
})
