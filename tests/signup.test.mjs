import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {GET} from '../app/account/route.js'
import {shell} from '../app/learn/assets.js'

const site='https://www.nurseonyx.com'
const testEmail='student@example.org'
const event={preventDefault(){}}
const js=fs.readFileSync('public/customer.js','utf8')
Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:'https://db.example.org',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'anon'})

async function account(path,storage,fetch){
 const html=await GET().text()
 const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(x=>[x[1],{value:'',setAttribute(){}}]))
 nodes.config.textContent=html.match(/id="config">([^<]+)/)[1]
 const history=[]
 const location=new URL(path,site)
 location.replace=v=>history.push(v)
 location.assign=v=>history.push(v)
 const ctx={fetch,URL,URLSearchParams,location,document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},
  sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  window:{location,addEventListener(){},history:{replaceState:(a,b,v)=>{location.href=new URL(v,site).href}}}}
 vm.runInNewContext(js,ctx)
 return {nodes,history,location,ctx}
}

for(const immediate of [false,true])test('successful signup loads sign-in, clears password and preserves enrollment '+(immediate?'with session':'pending confirmation'),async()=>{
 const storage=new Map()
 const {nodes,history}=await account('/account#enroll',storage,async(url,opts)=>{
  const target=new URL(url)
  assert.equal(target.pathname,'/auth/v1/signup')
  assert.equal(target.searchParams.get('redirect_to'),site+'/account')
  assert.equal(opts.method,'POST')
  return Response.json(immediate?{access_token:'unused'}:{id:'new'})
 })
 nodes.switch.onclick()
 nodes.email.value=testEmail
 nodes.password.value='password-placeholder'
 await nodes.credentials.onsubmit(event)
 assert.equal(nodes.password.value,'')
 assert.equal(history[0],'/account?signup='+(immediate?'created':'pending')+'#enroll')
 assert.ok(!storage.has('nox-learner'))
 assert.doesNotMatch(JSON.stringify([...storage.values()]),/password-placeholder|unused/)
 const login=await account(history[0],storage)
 assert.equal(login.location.href,site+'/account#enroll')
 assert.equal(login.nodes.authTitle.textContent,'Sign in')
 assert.equal(login.nodes.email.value,testEmail)
 assert.equal(login.nodes.password.value,'')
 assert.match(login.nodes.accountHint.textContent,immediate?/account is ready/:/inbox/)
})
test('email callback removes the confirmation fragment and ignores redirects',async()=>{
 const store=new Map()
 const page=await account('/account#access_token=demo&refresh_token=demo&type=signup&next=https://invalid.test',store)
 assert.equal(page.location.href,site+'/account')
 assert.equal(page.nodes.loginMessage.textContent,'Email confirmation received')
 assert.equal(store.size,0)
 const failure=await account('/account#error=access_denied&error_code=otp_expired',store)
 assert.equal(failure.location.href,site+'/account')
 assert.match(failure.nodes.accountHint.textContent,/expired/)
 assert.match(shell,/signup\?redirect_to=/)
 assert.match(shell,/location\.replace\('\/account\?signup=/)
})
test('errors stay on the signup form and explain what happened',async()=>{
 const {nodes,history}=await account('/account',new Map(),async()=>Response.json({msg:'Choose a longer password.'},{status:400}))
 nodes.switch.onclick()
 await nodes.credentials.onsubmit(event)
 assert.deepEqual(history,[])
 assert.equal(nodes.submit.disabled,false)
 assert.equal(nodes.switch.disabled,false)
 assert.equal(nodes.notice.textContent,'Choose a longer password.')
})
test('checkout opens only verified Stripe URLs, handles expiry and allows a safe retry',async()=>{
 const storage=new Map()
 let reply=Response.json({url:'https://checkout.stripe.com.invalid.example/'})
 const {nodes,history}=await account('/account#enroll',storage,async(url,opts)=>{
  assert.equal(url,'/api/store/enroll')
  assert.equal(opts.method,'POST')
  assert.equal(opts.headers.Authorization,'Bearer mock')
  return reply
 })
 storage.set('nox-learner',JSON.stringify({access_token:'mock'}))
 await nodes.enroll.onclick()
 assert.equal(history.length,0)
 assert.match(nodes.paymentStatus.textContent,/couldn’t open/)
 reply=Response.json({url:'https://checkout.stripe.com/c/pay/demo'})
 await nodes.enroll.onclick()
 assert.equal(history.shift(),'https://checkout.stripe.com/c/pay/demo')
 reply=Response.json({error:'signin'},{status:401})
 await nodes.enroll.onclick()
 assert.equal(history.shift(),'/account?signin=expired#enroll')
 assert.ok(!storage.has('nox-learner'))
})
