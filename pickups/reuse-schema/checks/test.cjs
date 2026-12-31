'use strict'
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')

async function run () {
  const {default: dsv} = await import(pathToFileURL(process.argv[2] + '/src/dsv.js'))
  const csv = dsv(',')
  const Original = global.Function
  let compiled = 0
  global.Function = new Proxy(Original, {
    construct (target, args) {
      compiled++
      return Reflect.construct(target, args)
    }
  })
  try {
    for (const mode of ['Repeated', 'Alternating', 'Wide']) {
      compiled = 0
      for (let i = 0; i < 12; i++) {
        const field = mode === 'Repeated' ? 'key' : mode === 'Wide' ? 'x'.repeat(8193) : (i % 2 ? 'id' : 'code')
        const rows = csv.parse(field + ',value\n12,猫\n2\n', (row, n, cols) => {
          assert.equal(cols[0],field)
          return { ...row, n }
        })
        assert.deepEqual(rows.slice(), [{[field]:'12',value:'猫',n:0},{[field]:'2',value:'',n:1}])
        rows.columns[0] = 'edited'
      }
      console.log('OBS|' + mode + ' schema|converter constructions|' + compiled)
    }
    assert.deepEqual(csv.parse('"a,b",c,c\n1,2,3\n')[0],{'a,b':'1', c:'3'})
    assert.deepEqual(dsv(';').parse('a,b;c;c\n1;2;3\n')[0],{'a,b':'1',c:'3'})
    assert.deepEqual(csv.parse('key\n4\n', row => null).slice(), [])
    assert.throws(() => csv.parse('key\n5\n', () => { throw new Error('user') }), /user/)
  } finally {
    global.Function = Original
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
