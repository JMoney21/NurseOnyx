import {businessReady,sendBusiness} from './business.mjs'
const sender='jamie@nurseonyx.com'
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const options=()=>({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
async function rpc(name,p,auth){
 const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:pub,SUPABASE_SERVICE_ROLE_KEY:service}=process.env
 const key=auth?pub:service
 if(!key||!url)throw Error()
 const res=await fetch(url+'/rest/v1/rpc/'+name,{...options(),method:'POST',headers:{apikey:key,Authorization:auth||'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(p)})
 if(!res.ok)throw Error()
 return res.json()
}
export const email=req=>handleMail(req,sendBusiness)
export async function handleMail(req,businessTransport){
 const auth=req.headers.get('authorization')
 if(!auth?.startsWith('Bearer '))return response({},401)
 const {RESEND_API_KEY:key,NOX_MAIL_ENABLED:enabled,NOX_MAIL_ADDRESS:address,VERCEL_ENV:env}=process.env
 const ready=Boolean(key&&address?.trim()&&enabled==='yes'&&env==='production')
 const owner=await rpc('nox_my_admin',{},auth).catch(()=>null)
 if(owner?.owner!==true)return response({},403)
 try{
 const who=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/auth/v1/user',{...options(),headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,Authorization:auth}})
 if(!who.ok)return response({},403)
 const {id:actor}=await who.json()
 if(!uuid.test(actor))return response({},403)
 const log=payload=>rpc('nox_mail',{p:{...payload,actor}})
 if(req.method==='GET')return response({ready,businessReady:businessReady(),address:address||'',...(await log({op:'history'}))})

 if(!['https://www.nurseonyx.com','https://nurseonyx.com'].includes(req.headers.get('origin'))||!req.headers.get('content-type')?.startsWith('application/json'))return response({},403)
 const data=await req.json().catch(()=>null)
 const {purpose,id,revision,subject,body,batch,confirmed,step,to:recipient}=data||{}
 const outreach=['school','partner'].includes(purpose)
 const business=data?.channel==='sendcorex'
 if(business&&(!outreach||data.businessConfirmed!==true||/^(re|fw|fwd)\s*:/i.test(String(subject).trim())))return response({},400)
 if(data?.channel&&!['sendcorex','resend'].includes(data.channel))return response({},400)
 if(business?!businessReady():!ready)return response({error:'Sending disabled'},503)
 if(confirmed!==true||!uuid.test(batch)||!['study','launch','demo','pilot','ambassador','test','partner','school'].includes(purpose)||
 (outreach&&(!Number.isSafeInteger(revision)||revision<1||typeof id!=='string'||!id||typeof recipient!=='string'||!Number.isInteger(step)||step<0||step>(purpose==='school'?1:2)))||
 (purpose!=='test'&&!outreach&&(!uuid.test(id)||!uuid.test(revision)))||typeof subject!=='string'||!subject.trim()||subject.length>140||/[\r\n\0]/.test(subject)||
 typeof body!=='string'||!body.trim()||body.length>6000)return response({},400)
 const claim=outreach?await rpc('nox_prospect_claim',{p:{actor,purpose,id,revision,subject,batch,step,to:recipient,channel:business?'sendcorex':'resend'}}):await log({op:'claim',purpose,id,revision,subject,batch})
 if(!claim.token)return response({status:claim.duplicate?'Duplicate':claim.limited?'Limit reached':'Blocked'},409)
 const {email:to,name,token}=claim
 const stop='https://www.nurseonyx.com/api/marketing/unsubscribe?t='+token
 const disclosure=business?'Commercial solicitation from NurseOnyx · ':''
 const text=disclosure+(outreach?body:body.replaceAll('{{first}}',()=>name.trim().split(/\s+/)[0]))+'\n\nJamie Vaughn, RN\nNurseOnyx · '+sender+'\n'+address+'\n\n'+(purpose==='test'?'Test preview · unsubscribe link omitted.':'NurseOnyx marketing email · Unsubscribe: '+stop)
 const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>')
 const html=outreach?`<div style="max-width:580px;margin:auto;font:16px/1.55 Arial;color:#142135"><div style="background:#101319;padding:22px;color:#ffca29;border-bottom:4px solid #ffca29"><img width="165" alt="NurseOnyx" src="https://www.nurseonyx.com/gold-brand.webp"><br>${purpose==='school'?'NURSING SCHOOL DEMOS':'FOUNDING BRAND PARTNERS'}</div><div style="padding:22px">${disclosure}${safe(body).replaceAll('https://www.nurseonyx.com/schools#demo','<a href="https://www.nurseonyx.com/schools#demo">https://www.nurseonyx.com/schools#demo</a>')}<p>Jamie Vaughn, RN<br>NurseOnyx · ${sender}</p></div><div style="padding:16px;background:#eef1f5;font-size:13px">${safe(address)}<br>NurseOnyx marketing email · <a href="${stop}">Unsubscribe</a></div></div>`:undefined
 let status='Unknown',provider=null
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to))status='Rejected'
 else if(business){
   try{
    const result=await businessTransport({token,from:'Jamie Vaughn | NurseOnyx <'+sender+'>',replyTo:sender,to:[to],subject,text,html,
     headers:{'List-Unsubscribe':'<'+stop+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}})
    status=result.status;provider=result.provider
   }catch{/* Unknown outcomes remain locked for review. */}
 }
 else try{
 const res=await fetch('https://api.resend.com/emails',{...options(),method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'nox-'+token},body:JSON.stringify({
 from:'Jamie Vaughn | NurseOnyx <'+sender+'>',reply_to:sender,to:[to],subject,text,html,
 ...(purpose==='test'?{}:{headers:{'List-Unsubscribe':'<'+stop+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}})
 })})
 if(res.ok){provider=(await res.json()).id;if(provider)status='Accepted'}
 else if(res.status<500)status='Rejected'
 }catch{}
 await log({op:'result',token,status,provider})
 return response({status})
 }catch{return response({error:'Check mail setup and recent attempts.'},503)}
}
export async function unsubscribe(req){
 const token=new URL(req.url).searchParams.get('t')
 const page=(content,status=200)=>new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>NurseOnyx email preferences</title><main style="max-width:480px;margin:10vh auto;font:18px system-ui;padding:20px"><h1>NurseOnyx</h1>'+content+'</main>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}})
 if(!uuid.test(token))return page('Invalid link. Contact '+sender,400)
 if(req.method==='GET')return page('<p>Stop future NurseOnyx marketing emails to this address?</p><form method="post"><button name="List-Unsubscribe" value="One-Click" style="padding:14px;background:#ffce34;border:0;font-size:18px">Unsubscribe</button></form>')
 try{
 if((await req.formData()).get('List-Unsubscribe')!=='One-Click')return page('Invalid request.',400)
 await rpc('nox_mail',{p:{op:'stop',token}})
 return page('Your unsubscribe request has been processed.')
 }catch{return page('Please retry or contact '+sender,503)}
}
