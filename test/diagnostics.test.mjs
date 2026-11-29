import test from 'node:test'
import assert from 'node:assert/strict'
import {messageDiagnostic,diagnosticAllowed,diagnosticError} from '../src/core/logging/diagnostics.js'
test('content mode requires an exact configured chat',()=>{
 const m={chat:'123@g.us',sender:'595981000000@s.whatsapp.net',text:'#ping',pushName:'Test',mtype:'conversation'}
 assert.equal(diagnosticAllowed(m.chat,{LOG_DIAGNOSTIC_CONTENT:'1'}),false)
 assert.equal(messageDiagnostic(m,{},'deadbeef',{}).preview,undefined)
 assert.equal(messageDiagnostic(m,{},'deadbeef',{LOG_DIAGNOSTIC_CONTENT:'1',LOG_DIAGNOSTIC_CHAT:'456@g.us'}).preview,undefined)
 assert.equal(messageDiagnostic(m,{},'deadbeef',{LOG_DIAGNOSTIC_CONTENT:'1',LOG_DIAGNOSTIC_CHAT:m.chat}).preview,'#ping')
})
test('error summaries never include raw objects and detailed diagnostics require opt-in',()=>{
 const e=new Error('request failed token=private')
 e.code='ETIMEDOUT';e.payload={password:'private'}
 assert.deepEqual(diagnosticError(e,{}),{errorType:'Error',errorCode:'ETIMEDOUT'})
 const detailed=diagnosticError(e,{LOG_DIAGNOSTIC_ERRORS:'1'})
 assert.match(detailed.detail,/request failed/)
 assert.ok(!JSON.stringify(detailed).includes('token=private'))
 assert.equal(detailed.payload,undefined)
})
