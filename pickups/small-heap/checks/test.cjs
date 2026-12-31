'use strict'
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')

async function run () {
  const { default: Flatbush } = await import(pathToFileURL(process.argv[2] + '/index.js'))
  for (const n of [432, 16383, 16384]) {
    const index = new Flatbush(n, n)
    for (let i = 0; i < n; i++) index.add(i * 3, 0)
    index.finish()
    const copy = Flatbush.from(index.data)
    const ids = copy.neighbors(0, 0, n)
    assert.deepEqual(ids, Array.from({ length: n }, (_, i) => i))
    assert.equal(copy._boxes.length, 4 * (n + 1))
    assert(copy._heap.ids.length >= n)
    console.log('OBS|' + n + ' points|heap ID bytes|' + copy._heap.ids.byteLength)
    assert.deepEqual(copy.neighbors(n * 3, 0, 1), [n - 1])
    let nested = false
    assert.deepEqual(copy.neighbors(0, 0, 2, 12, i => {
      if (!nested) {
        nested = true
        assert.deepEqual(copy.neighbors(5, 0, 1), [2])
      }
      return i % 2 === 1
    }), [1, 3])
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
