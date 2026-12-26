import {test} from 'node:test'
import assert from 'node:assert/strict'
import {POST} from '../app/api/store/checkout/route.js'
import {shell} from '../app/learn/assets.js'
const origin='https://preview.example.org'
const env={STRIPE_TEST_SECRET_KEY:'sk_test_fake',STORE_TEST_USER_ID:'learner',STORE_TEST_ORIGIN:origin,NEXT_PUBLIC_SUPABASE_URL:'https://db.example.org',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'fake'}
const req=(action,extra={},site=origin)=>POST(new Request(origin+'/api/store/checkout',{method:'POST',headers:{origin:site,Authorization:'Bearer fake'},body:JSON.stringify({action,...extra})}))
const testPrice='price_1UqjGVFJFyRZq33kUajB5moD'
const session={id:'cs_test_example',url:'https://checkout.stripe.com/c/pay/test',livemode:false,mode:'payment',client_reference_id:'learner',metadata:{sku:'nurseonyx-prep-12m'},status:'complete',payment_status:'paid',currency:'usd',amount_subtotal:4900,amount_total:5243,automatic_tax:{enabled:true,status:"complete"},total_details:{amount_tax:343},line_items:{data:[{price:{id:testPrice},quantity:1}]}}
test('sandbox boundaries and receipt verification',async t=>{
 const original=global.fetch
 t.after(()=>{global.fetch=original})
 let calls=0,user='learner',stripe=session,fields
 global.fetch=async (url,options)=>{
   if(url===env.NEXT_PUBLIC_SUPABASE_URL+'/auth/v1/user')return Response.json({id:user})
   assert.ok(url.startsWith('https://api.stripe.com/v1/checkout/sessions'))
   calls++;fields=options.body
   return Response.json(stripe)
 }
 Object.assign(process.env,env)
 for(const key of ['','sk_live_fake']){
   process.env.STRIPE_TEST_SECRET_KEY=key
   assert.equal((await req('start')).status,404)
 }
 Object.assign(process.env,env)
 assert.equal((await req('start',{},'https://wrong.example.org')).status,403)
 user='other'
 assert.equal((await req('start')).status,403)
 user='learner'
 assert.equal((await req('verify',{session:'cs_live_x'})).status,400)
 assert.equal(calls,0)
 assert.equal((await req('start',{amount:1})).status,200)
 assert.equal(fields.get('line_items[0][price]'),testPrice)
 assert.equal(fields.get('automatic_tax[enabled]'),'true')
 assert.equal(fields.get('mode'),'payment')
 assert.equal(fields.get('client_reference_id'),'learner')
 assert.equal(fields.get('payment_intent_data[metadata][learner]'),'learner')
 assert.equal(fields.get('payment_intent_data[metadata][sku]'),'nurseonyx-prep-12m')
 const verify=()=>req('verify',{session:session.id})
 assert.deepEqual(await (await verify()).json(),{verified:true})
 stripe={...session,payment_status:'unpaid'}
 assert.deepEqual(await (await verify()).json(),{verified:false})
 for(const change of [{client_reference_id:'other'},{livemode:true},{amount_total:1},{amount_subtotal:4200},{line_items:null},{total_details:{amount_tax:0}},{automatic_tax:{enabled:false}},{currency:'cad'},{metadata:{}}]){
   stripe={...session,...change}
   assert.equal((await verify()).status,403)
 }
 stripe={...session,url:'https://wrong.example.org'}
 assert.equal((await req('start')).status,502)
})
test('learning shell compiles with checkout and existing account flow',()=>{
 assert.ok(shell.includes('id="sandbox" hidden'))
 assert.ok(shell.includes('if(!account.seat)showSandbox()'))
 new Function(shell.split('<script>').pop().split('</script>')[0])
})
