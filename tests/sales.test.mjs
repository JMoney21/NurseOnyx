import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {available,webhook,enroll,sku} from '../app/api/store/sales.mjs'
const uid='afe31245-1200-4300-9000-123456789012'
const secret='whsec_example'
const price='price_example'
const now=Math.floor(Date.now()/1000)
const session={id:'cs_live_demo',status:'complete',payment_status:'paid',client_reference_id:uid,mode:'payment',livemode:true,
 metadata:{sku},amount_total:5243,currency:'usd',amount_subtotal:4900,total_details:{amount_tax:343},
 automatic_tax:{enabled:true,status:'complete'},line_items:{data:[{price:{id:price},quantity:1}]},
 payment_intent:{id:'pi_example',amount_received:5243,status:'succeeded',metadata:{sku,learner:uid},latest_charge:{paid:true,payment_intent:'pi_example',id:'ch_example',created:now,amount:5243,amount_refunded:0,livemode:true}}}
function event(obj=session,type='checkout.session.completed',time=now,signing=secret){
 const body=JSON.stringify({livemode:true,type,data:{object:obj}})
 const v=createHmac('sha256',signing).update(time+'.'+body).digest('hex')
 return new Request('https://www.nurseonyx.com/api/store/webhook',{method:'POST',body,headers:{'stripe-signature':'t='+time+',v1='+v}})
}
test('NCLEX only, closed by default, signed verification and refund handling',async t=>{
 const previous=global.fetch
 t.after(()=>global.fetch=previous)
 let ready=false,access=false,suspended=false
 const records=[]
 Object.assign(process.env,{NCLEX_SALES:'off',NCLEX_STRIPE_KEY:'rk_live_mock',NCLEX_PRICE_ID:price,NCLEX_WEBHOOK_SECRET:secret,SUPABASE_STORE_SECRET:'',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_example',NEXT_PUBLIC_SUPABASE_URL:'https://example.test',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'test'})
 let fields
 global.fetch=async(url,opts)=>{
  if(url.endsWith('nox_store_ready'))return Response.json(ready)
  if(url.endsWith('nox_record_prep')){assert.equal(opts.headers.apikey,'sb_secret_example');records.push(JSON.parse(opts.body));return new Response(null,{status:204})}
  if(url.endsWith('nox_learn'))return Response.json({access,seat:false,id:uid,suspended})
  if(url.includes('/prices/'))return Response.json({active:true,livemode:true,currency:'usd',unit_amount:4900,id:price,type:'one_time',tax_behavior:'exclusive',product:{active:true,metadata:{sku},tax_code:'txcd_20060058'}})
  if(url.endsWith('/sessions')){
   fields=opts.body
   return Response.json({...session,status:'open',url:'https://checkout.stripe.com/c/pay/test'})
  }
  if(url.includes('sessions?payment_intent'))return Response.json({data:[session]})
  if(url.includes('/sessions/cs_live_demo'))return Response.json(session)
  throw Error('Unexpected URL')
 }
 const request=new Request('https://www.nurseonyx.com/api/store/enroll',{method:'POST',headers:{Origin:'https://www.nurseonyx.com',Authorization:'Bearer example'},body:'{"price":1,"sku":"different"}'})
 assert.equal(await available(),false)
 process.env.NCLEX_SALES='enabled'
 assert.equal((await enroll(request)).status,409)
 ready=true
 const stripeKey=process.env.NCLEX_STRIPE_KEY
 delete process.env.NCLEX_STRIPE_KEY
 assert.equal(await available(),false)
 process.env.NCLEX_STRIPE_KEY=stripeKey
 assert.equal((await enroll(request)).status,200)
 assert.equal(fields.get('line_items[0][price]'),price)
 assert.equal(fields.has('payment_method_types[0]'),false)
 assert.equal(fields.has('payment_method_types'),false)
 assert.equal(fields.get('mode'),'payment')
 assert.equal(fields.get('billing_address_collection'),'required')
 assert.equal(fields.get('client_reference_id'),uid)
 assert.equal(fields.get('success_url'),'https://www.nurseonyx.com/account?payment=return')
 assert.equal(fields.get('cancel_url'),'https://www.nurseonyx.com/account?payment=cancel#enroll')
 assert.equal(fields.get('payment_intent_data[metadata][learner]'),uid)
 assert.equal(fields.get('automatic_tax[enabled]'),'true')
 suspended=true
 assert.equal((await enroll(request)).status,409)
 suspended=false
 access=true
 assert.equal((await enroll(request)).status,409)
 assert.equal((await webhook(event(session,undefined,now,'wrong'))).status,400)
 assert.equal((await webhook(event(session,undefined,now-400))).status,400)
 await webhook(event({...session,payment_status:'unpaid'}))
 session.amount_total=4900
 assert.equal((await webhook(event())).status,422)
 session.amount_total=5243
 assert.equal(records.length,0)
 assert.equal((await webhook(event())).status,200)
 assert.deepEqual(records[0],{p_payment:'pi_example',p_uid:uid,p_time:now,p_refunded:false})
 process.env.NCLEX_SALES='off'
 session.payment_intent.latest_charge.refunded=true
 assert.equal((await webhook(event({...session.payment_intent.latest_charge,metadata:{sku}},'charge.refunded'))).status,200)
 assert.equal(records[1].p_refunded,true)
})

test('store checks tolerate surrounding whitespace and keep provider errors private',async t=>{
 const before={...process.env}
 const env={NCLEX_SALES:'enabled',NCLEX_PRICE_ID:price,NCLEX_STRIPE_KEY:'  rk_live_example\n',NCLEX_WEBHOOK_SECRET:secret,SUPABASE_SERVICE_ROLE_KEY:'test',NEXT_PUBLIC_SUPABASE_URL:'https://example.test/',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'anon'}
 Object.assign(process.env,env)
 t.after(()=>{for(const k of Object.keys(env))if(k in before)process.env[k]=before[k];else delete process.env[k]})
 const logs=[]
 t.mock.method(console,'warn',(...v)=>logs.push(v.join(' ')))
 let denied=true
 t.mock.method(global,'fetch',async(url,opts)=>{
  if(url==='https://example.test/rest/v1/rpc/nox_store_ready')return Response.json(true)
  assert.equal(url,'https://api.stripe.com/v1/prices/'+price+'?expand[]=product')
  assert.equal(opts.headers.Authorization,'Bearer rk_live_example')
  if(denied)return Response.json({error:{message:'rk_live_example missing rak_product_read'}},{status:403})
  return Response.json({id:price,active:true,livemode:true,unit_amount:4900,type:'one_time',currency:'usd',tax_behavior:'exclusive',product:{active:true,metadata:{sku},tax_code:'txcd_20060058'}})
 })
 assert.equal(await available(),false)
 assert.deepEqual(logs,['[nox-enrollment] stripe-product-permission'])
 denied=false
 assert.equal(await available(),true)
 process.env.NCLEX_STRIPE_KEY='pk_live_example'
 assert.equal(await available(),false)
 assert.equal(logs.at(-1),'[nox-enrollment] public-key')
 assert.doesNotMatch(logs.join(' '),/live_example|rak_product_read/)
})

test('only the verified owner sees an actionable test-key warning',async t=>{
 const {GET}=await import('../app/api/store/enroll/route.js')
 const before={...process.env}
 const env={NCLEX_STRIPE_KEY:'rk_test_mock_value',NCLEX_SALES:'enabled',NCLEX_WEBHOOK_SECRET:secret,NEXT_PUBLIC_SUPABASE_URL:'https://example.test',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'mock'}
 Object.assign(process.env,env)
 t.after(()=>{for(const k of Object.keys(env))if(k in before)process.env[k]=before[k];else delete process.env[k]})
 t.mock.method(console,'warn',()=>{})
 let calls=0
 t.mock.method(global,'fetch',async(url,opts)=>{
  calls++
  assert.equal(url,'https://example.test/rest/v1/rpc/nox_my_admin')
  assert.equal(opts.headers.apikey,'anon')
  if(opts.headers.Authorization==='Bearer expired')return new Response(null,{status:401})
  return Response.json({owner:opts.headers.Authorization==='Bearer actual-owner'})
 })
 const read=async token=>GET(new Request('https://www.nurseonyx.com/api/store/enroll?owner=true',{headers:token?{Authorization:'Bearer '+token}:{}}))
 assert.deepEqual(await (await read()).json(),{available:false})
 assert.equal(calls,0)
 for(const role of ['expired','student','instructor'])assert.deepEqual(await (await read(role)).json(),{available:false})
 const res=await read('actual-owner')
 assert.match(res.headers.get('cache-control'),/private, no-store/)
 const result=await res.json()
 assert.equal(result.available,false)
 assert.match(result.guidance,/test mode/)
 assert.doesNotMatch(JSON.stringify(result),/mock_value|whsec_example|actual-owner/)
 assert.equal(calls,4)
})
