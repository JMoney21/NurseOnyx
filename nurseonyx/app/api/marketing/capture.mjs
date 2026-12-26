import {createHash} from 'node:crypto'
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export function clean(input,now=Date.now()){
 if(!input||input.website||!['challenge','pilot','demo','ambassador'].includes(input.kind))return null
 const field=(key,n)=>{
  const t=input[key]
  if(typeof t!=='string'||t.length>n||!t.trim()||/[\r\n\0]/.test(t))throw Error()
  return t.trim()
 }
 try{
  const kind=input.kind,email=field('email',254).toLowerCase(),name=field('name',100)
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return null
  const p={kind,name,email,source:['Instagram','Facebook','School website','Classmate','Direct','Homepage','Store'].includes(input.source)?input.source:'Direct'}
  if(kind==='challenge'){
   p.reminders=input.reminders===true;p.launch=input.launch===true
   if(uuid.test(input.ref))p.ref=input.ref
  }else p.school=field('school',160)
  if(kind==='demo'&&input.time){
    const t=field('time',16)
    if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)||!Number.isFinite(Date.parse(t+'Z')))return null
    const eastern=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(now).replace(' ','T')
    if(t<=eastern)return null
    p.details='Preferred time · '+t.replace('T',' ')+' ET'
  }
  if(kind==='pilot'){
   if(!/^\d{1,3}$/.test(input.size)||+input.size<1||+input.size>500)return null
   p.details=input.size+' students · '+field('skill',180)
  }
  if(kind==='ambassador')p.details=field('idea',450)
  return p
 }catch{return null}
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function capture(req,legacy=false){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({saved:false},415)
 if(Number(req.headers.get('content-length'))>4096)return reply({saved:false},413)
 const origin=req.headers.get('origin')
 if(origin&&origin!==new URL(req.url).origin)return reply({saved:false},403)
 const data=await req.json().catch(()=>null)
 const p=legacy?clean({...data,kind:'demo',source:'Homepage'}):uuid.test(data?.check)?{check:data.check}:clean(data)
 if(!p)return reply({saved:false},400)
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!base||!key)return reply({saved:false},503)
 const ip=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')?.split(',')[0]||'local'
 p.bucket=createHash('sha256').update(ip+'|'+new Date().toISOString().slice(0,10)+'|'+key).digest('hex')
 const headers={apikey:key,'Content-Type':'application/json'}
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key
 try{
  const r=await fetch(base+'/rest/v1/rpc/nox_capture',{method:'POST',headers,body:JSON.stringify({p}),signal:AbortSignal.timeout(9000),redirect:'error',cache:'no-store'})
  if(!r.ok)throw Error()
  const result=await r.json()
  return result.limited?reply({saved:false},429):reply(result)
 }catch{return reply({saved:false},502)}
}
