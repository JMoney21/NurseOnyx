import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { POST } from '../app/api/study/route.js'
const edition=(product,token)=>POST(new Request('https://www.nurseonyx.com/api/study?product='+product,{
  method:'POST',headers:token?{authorization:'Bearer '+token}:{}
}))
function sample(){
 const data={refs:Array.from({length:200},(_,i)=>'a'+(1000+i)),sources:[],guide:Array(16).fill([]),sheets:Array(6).fill([]),badges:Array(8).fill([]),math:Array(10).fill([0,0,0,Array(10).fill([])])}
 for(let i=0;i<10;i++)data['deck'+(i+1)]=Array.from({length:20},(_,j)=>['Example '+(i*20+j),'class','use','risk','cue','answer'])
 return data
}
test('study materials require an owner session and never send a partial product',async t=>{
 const orig=global.fetch
 t.after(()=>{global.fetch=orig})
 process.env.NEXT_PUBLIC_SUPABASE_URL='https://db.example.org'
 process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='anon'
 let calls=0,data=sample()
 global.fetch=async(url,opts)=>{
  calls++
  assert.equal(url,'https://db.example.org/rest/v1/rpc/nox_study_materials')
  assert.equal(opts.headers.apikey,'anon')
  assert.equal(opts.cache,'no-store')
  assert.equal(opts.redirect,'error')
  const token=opts.headers.Authorization
  if(token==='Bearer expired')return new Response(null,{status:401})
  return Response.json(token==='Bearer owner'?data:null)
 }
 assert.equal((await edition('pharm')).status,401)
 assert.equal(calls,0)
 assert.equal((await edition('kit','expired')).status,401)
 assert.equal((await edition('kit','learner')).status,403)
 const res=await edition('pharm','owner')
 assert.match(res.headers.get('cache-control'),/private, no-store/)
 const pharm=await res.json()
 assert.equal(pharm.cards.length,200)
 assert.equal(pharm.guide,undefined)
 const kit=await (await edition('kit','owner')).json()
 assert.equal(kit.guide.length,16)
 assert.equal(kit.math.length,10)
 assert.equal(kit.badges.length,8)
 data.math.pop()
 assert.equal((await edition('kit','owner')).status,503)
 data.deck2.pop()
 assert.equal((await edition('pharm','owner')).status,503)
})
test('static reader contains no paid deck or server credentials',()=>{
 const html=fs.readFileSync('public/study.html','utf8')
 const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
 assert.equal(scripts.length,2)
 for(const [,js] of scripts)new vm.Script(js)
 assert.doesNotMatch(html,/SERVICE_ROLE|sk_live_|rk_live_|"deck1":|"cards":\[\[|startStudy\(\{/i)
 assert.match(html,/\/api\/study\?product=/)
})

test('owner enrollment status checks availability without placing an order',async()=>{
 const nodes={sales:{hidden:true},salesTab:{hidden:true}}
 const el=id=>nodes[id]??={}
 let state=false,requests=0
 const ctx={
  window:{},el,bearer:async()=>'owner-demo',say:(id,text)=>{el(id).textContent=text},AbortSignal,
  fetch:async(url,opts)=>{
   assert.equal(url,'/api/store/enroll')
   assert.equal(opts.method??'GET','GET')
   assert.equal(opts.cache,'no-store')
   assert.equal(opts.headers.Authorization,'Bearer owner-demo')
   requests++
   return Response.json({available:state,...state?{}:{guidance:'Use a live key.'}})
  }
 }
 vm.runInNewContext(fs.readFileSync('public/sales.js','utf8'),ctx)
 await el('checkStore').onclick()
 assert.equal(requests,0)
 nodes.salesTab.hidden=false
 await el('checkStore').onclick()
 assert.match(el('checkoutState').textContent,/closed/)
 assert.equal(el('checkoutSetup').hidden,false)
 assert.equal(el('checkoutGuidance').textContent,'Use a live key.')
 state=true
 await el('checkStore').onclick()
 assert.match(el('checkoutState').textContent,/enabled/)
 assert.equal(el('checkoutSetup').hidden,true)
 assert.equal(el('checkoutGuidance').hidden,true)
 assert.equal(el('checkoutGuidance').textContent,'')
 assert.equal(requests,2)
})
