'use strict'
const assert = require('node:assert/strict')
const csv = require(process.argv[2] + '/index.js')

async function run () {
  for (const n of [128, 5]) {
    const parser = csv({outputByteOffset:true})
    const input = ['id,label\n']
    const expected = []
    let pos = 9
    for (let i=0; i<n; i++) {
      const line = i + ',"line\n' + i + '"\n'
      expected.push({byteOffset:pos,row:{id:String(i),label:'line\n' + i}})
      input.push(line)
      pos += Buffer.byteLength(line)
    }
    const whole = input.join('')
    parser.write(whole.slice(0,14))
    parser.write(whole.slice(14))
    const live = parser.readableLength
    console.log('OBS|' + n + ' records|rows queued before reads|' + live)
    parser.end()
    const got = []
    for await (const row of parser) got.push(row)
    assert.deepEqual(got, expected)
    console.log('OBS|' + n + ' drained|rows consumed|' + got.length)
  }
  const broken = csv({maxRowBytes:7})
  broken.end('id\n' + 'a\n'.repeat(24) + 'longlonglong\n')
  await assert.rejects(async () => {
    for await (const row of broken) assert.equal(row.id,'a')
  }, /maximum size/)
  const stopped = csv()
  stopped.write('id\n' + 'x\n'.repeat(40))
  stopped.destroy()
  await new Promise(resolve => stopped.once('close',resolve))
  assert.equal(stopped._pending ?? null, null)
}
const guard = setTimeout(() => { throw new Error('stream failed to finish') }, 5000)
run().catch(e => { console.error(e); process.exitCode = 1 }).finally(() => clearTimeout(guard))
