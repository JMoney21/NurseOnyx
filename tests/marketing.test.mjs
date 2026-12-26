import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clean,capture} from '../app/api/marketing/capture.mjs'
const info={name:'Example',email:'Learner@Example.com',kind:'challenge'}
test('opt-ins, referral and stage are separate from untrusted fields',()=>{
 const p=clean({...info,launch:true,reminders:'true',stage:'Won',ref:'bad'})
 assert.deepEqual(p,{name:'Example',email:'learner@example.com',source:'Direct',kind:'challenge',launch:true,reminders:false})
 for(const bad of [{kind:'abc'},{email:'not valid'},{name:' '},{website:'bot'},{kind:'pilot'},{kind:'ambassador'}])assert.equal(clean({...info,...bad}),null)
})
test('school requests validate dates and class sizes',()=>{
 const demo={...info,kind:'demo',school:'Example School'}
 assert.equal(clean({...demo,time:'2010-10-01T13:00'}),null)
 assert.match(clean({...demo,time:'2030-10-01T13:00'},0).details,/ET/)
 assert.equal(clean({...demo,kind:'pilot',size:'0',skill:'Charting'}),null)
 assert.equal(clean({...demo,kind:'pilot',size:'20',skill:'Charting'}).details,'20 students · Charting')
})
test('legacy demo request saved through private API, never emails',async t=>{
 const real=global.fetch
 t.after(()=>global.fetch=real)
 process.env.SUPABASE_SERVICE_ROLE_KEY='fake'
 process.env.NEXT_PUBLIC_SUPABASE_URL='https://db.example.com'
 let payload
 global.fetch=async(url,opts)=>{assert.equal(url,'https://db.example.com/rest/v1/rpc/nox_capture');payload=JSON.parse(opts.body).p;return Response.json({saved:true})}
 const make=origin=>new Request('https://example.com/api/demo-request',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({...info,school:'Test'})})
 assert.equal((await capture(make('https://other.example'),true)).status,403)
 assert.equal((await capture(make('https://example.com'),true)).status,200)
 assert.equal(payload.kind,'demo');assert.equal(payload.bucket.length,64)
})
