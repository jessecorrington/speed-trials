'use strict'
const assert = require('node:assert/strict')
const { once } = require('node:events')
const csv = require(process.argv[2] + '/index.js')

async function parse (parts, opts = {}, sample = false) {
  const parser = csv({ outputByteOffset: true, ...opts })
  const rows = []
  parser.on('data', row => rows.push(row))
  const finish = once(parser, 'end')
  let storage = 0
  for (const [i, part] of parts.entries()) {
    parser.write(Buffer.from(part))
    if (!i && sample) storage = parser._prev.buffer.byteLength
  }
  parser.end()
  await finish
  return { rows, storage }
}

async function run () {
  for (const text of ['id,value\n1,"a\nb"\n2,end', 'id,value\r\n1,X\r\n2,Y\r\n', 'id,value\n1,café\n2,猫']) {
    for (const raw of [false, true]) {
      const source = Buffer.from(text)
      const opts = { raw, headers: ['id', 'value'], skipLines: 1, newline: '\n' }
      const expected = (await parse([source], opts)).rows
      for (let split = 1; split < source.length; ++split) {
        const actual = await parse([source.subarray(0, split), source.subarray(split)], opts)
        assert.deepEqual(actual.rows, expected)
      }
    }
  }
  for (const tail of [8, 32768]) {
    const text = 'a'.repeat(65535 - tail) + '\n' + 'b'.repeat(tail)
    const opts = { headers: ['value'] }
    const got = await parse([text, 'c\nd\n'], opts, true)
    const reference = await parse([text + 'c\nd\n'], opts)
    assert.deepEqual(got.rows, reference.rows)
    assert.equal(got.rows[1].byteOffset, 65536 - tail)
    console.log('OBS|' + tail + ' byte tail|bytes backing pending row|' + got.storage)
  }
  for (const raw of [false, true]) {
    const opts = { headers: ['value'], raw }
    const a = Buffer.from('x'.repeat(65530) + '\n"a\n猫')
    const b = Buffer.from('""q"\nend\n')
    const ref = await parse([Buffer.concat([a, b])], opts)
    for (const at of [a.length - 1, a.length, a.length + 1]) {
      const whole = Buffer.concat([a, b])
      const split = await parse([whole.subarray(0, at), whole.subarray(at, at + 2), whole.subarray(at + 2)], opts)
      assert.deepEqual(split.rows, ref.rows)
    }
  }
  await assert.rejects(parse(['id\n1234', '56789\n'], { maxRowBytes: 6 }), /maximum size/)
}
run().catch(e => { console.error(e); process.exitCode = 1 })
