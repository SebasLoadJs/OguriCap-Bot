import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLegacyFlowButtons, normalizeCarouselMessages } from '../lib/legacy-flow-buttons.js'
test('carousel cards with no copy code retain their quick replies',()=>{
 const buttons=buildLegacyFlowButtons([['Abrir','#menu']],null,[],[])
 assert.equal(buttons.length,1)
 assert.deepEqual(JSON.parse(buttons[0].buttonParamsJson),{display_text:'Abrir',id:'#menu'})
 assert.deepEqual(buildLegacyFlowButtons(undefined,undefined),[])
})
test('copy codes preserve full scalar or tuple values',()=>{
 assert.equal(JSON.parse(buildLegacyFlowButtons([],'ABCD')[0].buttonParamsJson).copy_code,'ABCD')
 assert.equal(JSON.parse(buildLegacyFlowButtons([],[['1234']])[0].buttonParamsJson).copy_code,'1234')
})
test('invalid optional links and list entries are ignored',()=>{
 const buttons=buildLegacyFlowButtons([],null,[['bad','javascript:alert(1)'],['ok','https://example.com']],[null])
 assert.equal(buttons.length,1)
 assert.equal(buttons[0].name,'cta_url')
})
test('carousel enforces bounded card count and tuple format',()=>{
 assert.throws(()=>normalizeCarouselMessages([]))
 assert.throws(()=>normalizeCarouselMessages(Array.from({length:11},()=>[])))
 assert.throws(()=>normalizeCarouselMessages([{}]))
 assert.equal(normalizeCarouselMessages([[],[]]).length,2)
})
