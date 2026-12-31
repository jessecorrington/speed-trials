// No server or npm install. Run against the source checkout chosen by probe.py.
'use strict'
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { FormData } = require(resolve(process.argv[2], 'lib/web/fetch/formdata.js'))

// Model set as producing a fresh list, independently of either implementation.
function replaced (entries, key, value) {
  const first = entries.findIndex(([name]) => name === key)
  const rest = entries.filter(([name]) => name !== key)
  rest.splice(first < 0 ? rest.length : first, 0, [key, value])
  return rest
}

function check () {
  for (let size = 0; size <= 8; size++) {
    for (let mask = 0; mask < (1 << size); mask++) {
      const form = new FormData()
      for (let i = 0; i < size; i++) form.append((mask >> i & 1) ? 'tag' : 'k' + i, '' + i)
      const original = [...form]
      const cursor = form.entries()
      if (size) cursor.next()
      const expected = replaced(original, 'tag', 'changed')
      form.set('tag', 'changed')
      assert.deepEqual([...form], expected)
      assert.deepEqual([...cursor], expected.slice(size ? 1 : 0))
      form.set('tag', 'again')
      assert.deepEqual([...form], replaced(expected, 'tag', 'again'))
      form.append('x', 'new')
      assert.equal([...form].at(-1)[1], 'new')
    }
  }
  const file = new File(['bytes'], 'x.bin')
  const form = new FormData()
  form.append('file', file)
  form.append('tag', 'unchanged')
  form.set('tag', { toString () { form.append('tag', 'extra'); return 'value' } })
  assert.equal(form.get('file'), file)
  assert.deepEqual(form.getAll('tag'), ['value'])
  form.set('file', file, 'new.bin')
  assert.equal(form.get('file').name, 'new.bin')
  assert.equal(form.get('file').size, 5)
}

// Observe only arrays returned by slice and filter on lists of entries.
// Restore the original methods before checking the output. No heap estimate.
function observe (label, count, every) {
  const form = new FormData()
  for (let i = 0; i < count; i++) form.append(every && i % every === 0 ? 'tag' : 'k' + i, '' + i)
  const expected = replaced([...form], 'tag', 'value')
  const slice = Array.prototype.slice
  const filter = Array.prototype.filter
  let slots = 0
  function track (method) {
    return function (...args) {
      const out = Reflect.apply(method, this, args)
      if (this.length && this[0] && typeof this[0].name === 'string' && 'value' in this[0]) slots += out.length
      return out
    }
  }
  try {
    Array.prototype.slice = track(slice)
    Array.prototype.filter = track(filter)
    form.set('tag', 'value')
  } finally {
    Array.prototype.slice = slice
    Array.prototype.filter = filter
  }
  assert.deepEqual([...form], expected)
  console.log('OBS|' + label + '|temporary entry slots|' + slots)
}

check()
observe('Every fourth field', 1024, 4)
observe('No matching field', 1024, 0)
observe('All fields match', 1024, 1)
observe('One field', 1, 1)
