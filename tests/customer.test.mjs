import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {GET as page} from '../app/account/route.js'
import {GET as history} from '../app/api/store/history/route.js'
const uid='10000000-0000-4000-8000-000000000001'
const other='10000000-0000-4000-8000-000000000002'
Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:'https://example.test',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'test',STORE_TEST_USER_ID:uid,STRIPE_TEST_SECRET_KEY:'sk_test_fake',STORE_HISTORY_READ_KEY:''})
test('only verified account, matching payment, correct mode and Stripe receipt',async t=>{
 const original=global.fetch
 t.after(()=>{global.fetch=original})
 let id=uid
 const p={id:'pi_example',status:'succeeded',currency:'usd',amount_received:5243,livemode:false,metadata:{sku:'nurseonyx-prep-12m',learner:uid},latest_charge:{payment_intent:'pi_example',created:10000,paid:true,receipt_url:'https://pay.stripe.com/receipts/abc',amount_refunded:0}}
 const req=new Request('https://example.test/api/store/history?learner='+other,{headers:{authorization:'Bearer token'}})
 global.fetch=async url=>{
  if(url.includes('/auth/v1/user'))return Response.json({id})
  assert.ok(new URL(url).searchParams.get('query').includes(uid))
  return Response.json({data:[p,{...p,metadata:{...p.metadata,learner:other}},{...p,livemode:true},{...p,status:'canceled'}]})
 }
 assert.equal((await history(new Request(req.url))).status,401)
 const result=await (await history(req)).json()
 assert.equal(result.orders.length,1)
 assert.equal(result.sandbox,true)
 assert.equal(result.orders[0].amount,5243)
 assert.equal(result.orders[0].receipt,p.latest_charge.receipt_url)
 p.latest_charge.receipt_url='https://pay.stripe.com.bad.test/receipts/abc'
 assert.equal((await (await history(req)).json()).orders[0].receipt,null)
 id=other
 assert.equal((await (await history(req)).json()).configured,false)
})
for(const mode of ['active','seat','preview'])test('account '+mode,async()=>{
 const html=await page().text()
 function element(){return {value:'',setAttribute(){},append(){},querySelector:element}}
 const nodes=Object.fromEntries(Array.from(html.matchAll(/ id="([^"]+)"/g),m=>[m[1],element()]))
 const tabs=Array.from(html.matchAll(/data-view="([^"]+)"/g),m=>({...element(),dataset:{view:m[1]}}))
 nodes.config.textContent=html.match(/id="config">([^<]+)/)[1]
 let session=null
 const user={id:uid,email:'test@example.org',user_metadata:{}}
 const ctx={document:{getElementById:id=>nodes[id],querySelectorAll:()=>tabs,createElement:element},sessionStorage:{setItem:(key,s)=>session=s,getItem:()=>session,removeItem:()=>session=null},window:{addEventListener(){}},location:{hash:'',replace(){}},
 fetch:async (url,options)=>{
  if(url.includes('/auth/v1/token'))return Response.json({access_token:'token'})
  if(url.endsWith('/auth/v1/user')){
   if(options.method==='PUT')user.user_metadata=JSON.parse(options.body).data
   return Response.json(user)
  }
  if(url.endsWith('/nox_learn')){
   assert.equal(JSON.parse(options.body).cmd.op,'read')
   return Response.json({id:uid,rev:1,access:mode==='active',seat:mode==='seat'})
  }
  if(url.endsWith('/history'))return Response.json({configured:false})
  return Response.json({})
 }}
 vm.createContext(ctx)
 vm.runInContext(fs.readFileSync('public/customer.js','utf8'),ctx)
 const event={preventDefault(){}}
 await nodes.credentials.onsubmit(event)
 assert.equal(nodes.desk.hidden,false)
 assert.equal(nodes.course.href,mode==='active'?'/learn':'/products#quiz')
 assert.equal(nodes.badge.textContent,({active:'Active',seat:'Reserved',preview:'Free preview'})[mode])
 nodes.avatar.onclick()
 nodes.display.value='Alex Doe'
 nodes.exam.value='2027-12-15'
 await nodes.preferences.onsubmit(event)
 assert.equal(nodes.hello.textContent,'Welcome, Alex')
 assert.equal(user.user_metadata.nox_exam,'2027-12-15')
 await ctx.purchases()
 assert.match(nodes.records.textContent,/not connected/)
 await nodes.logout.onclick()
 assert.equal(session,null)
})
