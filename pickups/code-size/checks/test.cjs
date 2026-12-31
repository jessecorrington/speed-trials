'use strict'
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')

async function run () {
  const {encode, decode} = await import(pathToFileURL(process.argv[2] + '/index.js'))
  const {default: Pbf} = await import(pathToFileURL(process.cwd() + '/pbf.mjs'))
  const point = {type:'Point',coordinates:[2, 3]}
  const feature = (properties, id) => ({type:'Feature', geometry:point, properties, id})
  for (const [label, rare, hot] of [['Frequent last', 128, 64], ['At boundary', 120, 64],
        ['All once', 136, 1], ['Frequent first', 128, 64]]) {
    const one = Object.fromEntries(Array.from({length: rare}, (_, i) => ['once_' + i, i]))
    const common = Object.fromEntries(Array.from({length: 8}, (_, i) => ['state' + i, i]))
    const features = Array.from({length:hot}, (_, i) => feature(common, i))
    if (label === 'Frequent first') features.push(feature(one, 72))
    else features.unshift(feature(one, 72))
    const doc = {type: 'FeatureCollection', features}
    const encoded = encode(doc, new Pbf())
    const restored = decode(new Pbf(encoded))
    assert.deepEqual(restored,doc)
    for (let i=0; i<features.length; i++) {
      assert.deepEqual(Object.keys(restored.features[i].properties),Object.keys(features[i].properties))
    }
    assert.deepEqual(encode(doc, new Pbf()), encoded)
    console.log('OBS|' + label + '|wire bytes|' + encoded.length)
    console.log('OBS|' + label + ' count|restored features|' + restored.features.length)
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
