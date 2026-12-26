import {test} from 'node:test'
import assert from 'node:assert/strict'
import {email,unsubscribe} from '../app/api/marketing/mail.mjs'
test('manual owner sends and safe unsubscribe, no real provider requests',async t=>{
 const original=global.fetch
 t.after(()=>global.fetch=original)
 Object.assign(process.env,{RESEND_API_KEY:'mock',NOX_MAIL_ADDRESS:'Test office',VERCEL_ENV:'production',NOX_MAIL_ENABLED:'no',NEXT_PUBLIC_SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'mock',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'mock'})
 const id=crypto.randomUUID(),token=crypto.randomUUID(),body={purpose:'demo',id,revision:crypto.randomUUID(),batch:crypto.randomUUID(),confirmed:true,subject:'Hello',body:'Hi {{first}}',to:'injected@example.org'}
 const req=(b=body)=>new Request('https://www.nurseonyx.com/api/marketing/email',{method:'POST',headers:{authorization:'Bearer mock',origin:'https://www.nurseonyx.com','content-type':'application/json'},body:JSON.stringify(b)})
 let owner=false,blocked=false,count=0,stops=0
 global.fetch=async (url,opts)=>{
  if(url.endsWith('/nox_my_admin'))return Response.json({owner})
  if(url.endsWith('/user'))return Response.json({id})
  if(url.endsWith('/nox_mail')){
   const {p}=JSON.parse(opts.body)
   if(p.op==='claim')return Response.json(blocked?{blocked:true}:{email:'school@example.org',name:'Alex Smith',token})
   if(p.op==='stop')stops++
   return Response.json({ok:true})
  }
  assert.equal(url,'https://api.resend.com/emails')
  const m=JSON.parse(opts.body);count++
  assert.deepEqual(m.to,['school@example.org']);assert(m.text.includes('Hi Alex'));assert(m.text.includes(token));assert(m.text.includes('Test office'))
  return Response.json({id:'mock'})
 }
 assert.equal((await email(req())).status,403)
 owner=true;assert.equal((await email(req())).status,503)
 process.env.NOX_MAIL_ENABLED='yes'
 assert.equal((await email(req({...body,confirmed:false}))).status,400)
 blocked=true;assert.equal((await email(req())).status,409)
 assert.equal(count,0);blocked=false
 assert.equal((await (await email(req())).json()).status,'Accepted')
 assert.equal(count,1)
 const link='https://www.nurseonyx.com/api/marketing/unsubscribe?t='+token
 assert.equal((await unsubscribe(new Request(link))).status,200)
 assert.equal(stops,0)
 await unsubscribe(new Request(link,{method:'POST',body:new URLSearchParams({'List-Unsubscribe':'One-Click'})}));assert.equal(stops,1)
})
