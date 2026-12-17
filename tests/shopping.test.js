import test from 'node:test'
import assert from 'node:assert/strict'
import {wallet,shopAt} from '../src/shopping.js'

test('older slots receive starting money and purchases never overdraw',()=>{
  const a=wallet()
  assert.equal(a.data.euros,50)
  for(let i=0;i<10;i++)assert.ok(a.purchase('toast'))
  assert.equal(a.purchase('apple'),false)
  const b=wallet(JSON.parse(JSON.stringify(a.data)))
  assert.equal(b.data.euros,0)
  assert.equal(b.data.bag.toast,10)
  assert.ok(b.consume('toast'))
  assert.equal(b.consume('coffee'),false)
  assert.equal(a.data.bag.toast,10)
  assert.equal(b.data.boost,105)
  b.advance(0,120)
  assert.equal(b.data.boost,0)
})

test('driving progress carries across reloads without paying twice',()=>{
  const a=wallet()
  assert.equal(a.advance(498,1),0)
  const b=wallet(a.data)
  assert.equal(b.advance(504,1),10)
  assert.equal(b.data.metres,2)
  assert.equal(b.data.euros,60)
})

test('both shops are accessible on foot only',()=>{
  const game={p:{x:-202,z:-463,y:79.55,grounded:true}}
  assert.equal(shopAt(game).name,'Mercado')
  game.p.x=-191
  assert.equal(shopAt(game).name,'Café Cumbre')
  game.car={}
  assert.equal(shopAt(game),null)
})
