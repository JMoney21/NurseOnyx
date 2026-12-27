import test from 'node:test'
import assert from 'node:assert/strict'
import {handleMail} from '../app/api/marketing/mail.mjs'
import {sendBusiness} from '../app/api/marketing/business.mjs'

test('business route is isolated, manual and disabled by default', async t=>{
 const old=global.fetch
 t.after(()=>{global.fetch=old})
 Object.assign(process.env,{VERCEL_ENV:'production',NOX_MAIL_ENABLED:'yes',NOX_MAIL_ADDRESS:'Example address',NEXT_PUBLIC_SUPABASE_URL:'https://mock.invalid',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'example',SUPABASE_SERVICE_ROLE_KEY:'mock',NOX_B2B_ENABLED:'no',SENDCOREX_API_KEY:'mock'})
 let sent=0,allowed=false,resend=0
 const id=crypto.randomUUID()
 global.fetch=async (url,o)=>{
  if(url.endsWith('nox_my_admin'))return Response.json({owner:true})
  if(url.endsWith('/user'))return Response.json({id})
  if(url.endsWith('nox_prospect_claim')){
   assert.equal(JSON.parse(o.body).p.channel,'sendcorex')
   return Response.json(allowed?{token:crypto.randomUUID(),email:'test@example.org'}:{blocked:true})
  }
  if(url.endsWith('nox_mail'))return Response.json({ok:true})
  resend++
  throw Error()
 }
 const send=(extra={},smtp=async m=>{
  assert.deepEqual(m.to,['test@example.org'])
  assert.match(m.html,/Commercial solicitation/)
  assert.match(m.text,/Example address/)
  assert.match(m.headers['List-Unsubscribe'],/unsubscribe/)
  sent++
  return {status:'Accepted',provider:'mock'}
 })=>handleMail(new Request('https://www.nurseonyx.com/api/marketing/email',{method:'POST',headers:{origin:'https://www.nurseonyx.com',authorization:'Bearer mock','content-type':'application/json'},body:JSON.stringify({channel:'sendcorex',businessConfirmed:true,confirmed:true,purpose:'school',step:0,id,revision:1,subject:'Example',body:'Example',batch:id,to:'test@example.org',...extra})}),smtp)
 assert.equal((await send()).status,503)
 process.env.NOX_B2B_ENABLED='yes'
 assert.equal((await send({businessConfirmed:false})).status,400)
 assert.equal((await send({confirmed:false})).status,400)
 assert.equal((await send({purpose:'launch'})).status,400)
 assert.equal((await send()).status,409)
 assert.equal(sent,0)
 allowed=true
 assert.equal((await (await send()).json()).status,'Accepted')
 assert.equal(sent,1)
 assert.equal((await (await send({},async()=>{throw Error()})).json()).status,'Unknown')
 assert.equal(resend,0)
 global.fetch=async (url,opts)=>{
  assert.equal(url,'https://mail.sendcorex.com/v3.0/send')
  assert.equal(opts.headers.Authorization,'mock')
  assert.equal(opts.headers['Idempotency-Key'],'nox-'+id)
  const data=JSON.parse(opts.body)
  assert.equal(data.transactional,false)
  assert.equal(data.to,'test@example.org')
  assert.match(data.body,/Unsubscribe/)
  assert.equal(data.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
  return Response.json({success:true,id:'test'})
 }
 assert.equal((await sendBusiness({to:['test@example.org'],html:'Unsubscribe',headers:{'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},token:id})).status,'Accepted')
})
