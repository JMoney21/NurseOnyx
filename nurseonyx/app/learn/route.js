import { addCases } from './nextgen.mjs'
import { shell, digest, school } from './assets'
import { addReadiness } from './readiness.mjs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const headers={'X-Robots-Tag':'noindex','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}
export function GET(){
 if(!key||!url)return new Response('Learning service unavailable',{status:503})
 return new Response(shell.replace('__CONFIG__',()=>JSON.stringify({url,key}).replaceAll('<','\\u003c')),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
export async function POST(req){
 const Authorization=req.headers.get('authorization')
 if(!Authorization?.startsWith('Bearer ')||!url||!key)return new Response(null,{status:401})
 const result=await fetch(url+'/rest/v1/rpc/nox_learn',{method:'POST',cache:'no-store',headers:{apikey:key,Authorization,'Content-Type':'application/json'},body:JSON.stringify({cmd:{op:'open'}})})
 if(!result.ok)return new Response(null,{status:403})
 const account=await result.json()
 let script=account.admin===true?school:null
 if(account.access===true){
   const bytes=gunzipSync(Buffer.from(account.bundle||'','base64'),{maxOutputLength:3000000})
   if(createHash('sha256').update(bytes).digest('hex')!==digest)return new Response(null,{status:503})
   script=addReadiness(bytes.toString('utf8'))
   if(account.owner===true){
     // A whole-bank sign-off is distinct from individual review entries.
     script=addCases(script).replace(' / 2,000 approved',' / 2,000 individual approvals')
       .replace('Case revision 2 · Check','The owner confirmed the bank review separately. A Revise flag suspends learner access. Check')
   }
 }
 delete account.bundle
 return Response.json({account,script},{headers})
}

