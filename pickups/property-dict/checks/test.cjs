'use strict'
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')

async function run () {
  const {encode, decode} = await import(pathToFileURL(process.argv[2] + '/index.js'))
  const {default: Pbf} = await import(pathToFileURL(process.cwd() + '/pbf.mjs'))
  for (const distinct of [1, 8, 32]) {
    const properties = Object.fromEntries(Array.from({length: 32}, (_, i) => ['k' + i, 'district-' + (i % distinct)]))
    const feature = {type:'Feature', id: 12, geometry:{type:'Point',coordinates:[1, 2]}, properties}
    const bytes = encode(feature, new Pbf())
    assert.deepEqual(decode(new Pbf(bytes)), feature)
    console.log('OBS|' + distinct + ' distinct values|wire bytes|' + bytes.length)
  }
  const mixed = {a: 1, b: '1', c: 1, d: '1', e: null, f: true, g: '🐛', h: '🐛',
    i: '', j: '', k: {x: 1}, l: {x: 1}, m: -2, n: false, o: 'toString'}
  const doc = {type: 'FeatureCollection', note: 'a', two: 'a', features: [1,2].map(id =>
    ({type:'Feature', id, name:'x', label:'x', properties: mixed, geometry:{type:'Point',coordinates:[id,2]}}))}
  const got = decode(new Pbf(encode(doc, new Pbf())))
  assert.deepEqual(got,doc)
  assert.notEqual(got.features[0].properties.k,got.features[0].properties.l)
}
run().catch(e => { console.error(e); process.exitCode = 1 })
