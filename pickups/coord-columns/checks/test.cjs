'use strict'
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
async function check () {
  const {default: KDBush} = await import(pathToFileURL(process.argv[2] + '/index.js'))
  const prepared = typeof KDBush.prototype.prepareRange === 'function'
  for (const [label, n, node, width] of [['Strip',256,256,1], ['Wide',256,256,256],
    ['Default leaf',64,64,1], ['Tree',257,12,16], ['Empty',0,32,16]]) {
    const index = new KDBush(n, node)
    if (prepared) assert.throws(() => index.prepareRange(), /finish/)
    for (let i = 0; i < n; i++) index.add(i, i % 7)
    index.finish()
    const prior = Buffer.from(index.data.slice(0))
    const restored = KDBush.from(index.data)
    const lines = new Set()
    let reads = 0
    const trace = (a, kind) => new Proxy(a, {get (target,key) {
      if (typeof key === 'string' && /^\d+$/.test(key)) {
        lines.add(kind + Math.floor(+key * target.BYTES_PER_ELEMENT / 64))
        reads++
      }
      return target[key]
    }})
    let storage = 0
    if (prepared) {
      index.prepareRange()
      storage = index._rangeX.byteLength
      index._rangeX = trace(index._rangeX,'x')
    }
    index.coords = trace(index.coords,'xy')
    const rect = [0,0,width-1,6]
    const got = index.range(...rect)
    assert.deepEqual(got,restored.range(...rect))
    assert.deepEqual(got.slice().sort((a,b)=>a-b),Array.from({length:Math.min(n,width)},(_,i)=>i))
    console.log('OBS|' + label + '|modeled 64-byte coordinate lines|' + lines.size)
    console.log('OBS|' + label + ' reads|coordinate reads|' + reads)
    console.log('OBS|' + label + ' storage|additional column bytes|' + storage)
    assert.deepEqual(index.within(1,0,5),restored.within(1,0,5))
    if (prepared) index.prepareRange(false)
    lines.clear()
    reads = 0
    assert.deepEqual(index.range(...rect),got)
    console.log('OBS|' + label + ' no column|modeled 64-byte coordinate lines|' + lines.size)
    assert.deepEqual(prior,Buffer.from(index.data))
  }
  for (const Type of [Int8Array,Uint16Array,Float32Array,Float64Array]) {
    const x = new KDBush(35, 6, Type)
    for (let i=0;i<35;i++) x.add((i*13)%17, i%3)
    x.finish()
    const rects = [[0,0,16,2], [7,1,7,2], [3,2,2,0], [NaN,0,2,1]]
    const refs = rects.map(r => x.range(...r))
    if (prepared) x.prepareRange()
    assert.deepEqual(rects.map(r => x.range(...r)),refs)
  }
}
check().catch(e=>{ console.error(e); process.exitCode=1 })
