import assert from 'node:assert/strict'
import {climate,fields,weatherNames} from '../../src/climate.js'
const day=2*Math.PI*69
const keys=[...fields,'flash','light','ambient','haze']
const near=(a,b,eps)=>assert.ok(Math.abs(a-b)<=eps)
const seen=new Set()
for(let i=-1000;i<day*10;i++){
 const t=i*.1
 const a=climate(t),b=climate(t+day),c=climate(t+.1)
 seen.add(a.id)
 for(const key of fields){
  near(a[key],b[key],1e-11)
  near(a[key],c[key],.02)
 }
 assert.deepEqual(a,climate(t))
 for(let id=0;id<6;id++){
  const w=climate(t,id)
  assert.equal(w.name,weatherNames[id])
  assert.ok(w.light>0&&w.ambient>0&&w.haze>=1)
  for(const k of keys)assert.ok(Number.isFinite(w[k]))
  for(const k of [...fields,'flash'])assert.ok(w[k]>=0&&w[k]<=1)
  if(id!==3)assert.equal(w.flash,0)
 }
}
assert.equal(seen.size,6)
assert.equal(climate(0).id,0)
assert.ok(climate(1.75,3).flash>.61)
assert.ok(climate(4.1,3).flash<.001)
assert.deepEqual(climate(12,1000),climate(12))
assert.deepEqual(climate(12,-2),climate(12))
console.log('PASS six climates, automatic cycle, wrap, precipitation and lightning.')

// Exercise the actual render state without creating a WebGL context.
import {buildSync} from 'esbuild'
import * as T from 'three'
const bundle=buildSync({entryPoints:['src/weather.ts'],bundle:true,format:'esm',platform:'node',write:false,minify:true})
const {weather}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
globalThis.innerHeight=900
const compare=[]
for(const fps of [14,30,60,120]){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(49,1.6,.118,3000),tick=weather(scene)
 let w=tick(0,0,0,0,lens),maxRise=0,maxExposure=0
 assert.equal(w.rain,0)
 const n=scene.children.length
 for(let i=1;i<=5*fps;i++){
  lens.position.set(309,135+i*30/fps,-340-37*i/fps)
  const prev=w.rain,drift=w.windage,prior=w.exposure
  w=tick(1/fps,i/fps,i/fps,3,lens)
  assert.ok(w.rain>=prev&&w.rain-prev<.11)
  assert.ok(w.windage>drift)
  assert.ok(w.horizon.every(c=>Number.isFinite(c)&&c>=0&&c<=1))
  assert.ok(w.boltAxis.toArray().every(Number.isFinite))
  if(i===fps)compare.push(w.rain)
  maxRise=Math.max(maxRise,w.flash)
  maxExposure=Math.max(maxExposure,w.exposure)
  assert.ok(Math.abs(w.exposure-prior)*fps<2.29,'exposure slope')
  assert.ok(w.exposure>=0&&w.exposure<=.34)

 }
 assert.ok(maxRise>.44)
 assert.ok(maxExposure>.12)
 assert.ok(w.rain>.99)
 for(let i=1;i<=5*fps;i++){
  const prev=w.rain
  w=tick(1/fps,5+i/fps,5+i/fps,4,lens,true)
  assert.ok(w.rain<prev&&w.snow>0)
  assert.equal(scene.children.length,n)
 }
 assert.ok(w.snow>.99&&w.rain<.001)
}
for(const k of compare)near(k,compare[0],1e-9)
console.log('PASS blended fronts, world positions, storm illumination and 14/30/60/120 Hz transitions.')
