// Run manually in the protected production build environment only. No mail,
// no card, no browser session, and no output of credentials or one-time URLs.
import {randomBytes,randomUUID} from 'node:crypto'
const site='https://www.nurseonyx.com'
const account=site+'/account'
const db=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/,'')
const api=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
const service=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
const stripe=process.env.NCLEX_STRIPE_KEY?.trim()
const info=x=>console.log('[prep-signup] '+x)
const send=(url,options={})=>fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),...options})
const json=(headers,data)=>({method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)})
async function verify(){
 if(process.argv[2]!=='--temporary-account'||process.env.VERCEL_ENV!=='production')return info('skipped')
 if(!db?.startsWith('https://')||!api||!service||!/^(rk|sk)_live_/.test(stripe))return info('configuration')
 const admin={apikey:service,...service.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+service}}
 const run=randomUUID()
 const email='nox-release-'+run+'@example.org'
 const password=randomBytes(24).toString('hex')+'!Rb3'
 const adminURL=db+'/auth/v1/admin'
 const out=await send(adminURL+'/generate_link?redirect_to='+encodeURIComponent(account),json(admin,{type:'signup',email,password,data:{nox_signup_check:run}}))
 if(!out.ok)return info('link-'+out.status)
 const created=await out.json()
 if(created.email!==email||!created.id||!/^[0-9a-f-]{36}$/i.test(created.id)||created.user_metadata?.nox_signup_check!==run)return info('unverified-fixture')
 try{
  const link=new URL(created.action_link)
  if(link.origin!==new URL(db).origin||link.pathname!=='/auth/v1/verify'||link.searchParams.get('type')!=='signup')return info('link-destination')
  // Do not follow a redirect carrying a token. Inspect the destination only.
  const confirmation=await send(link,{redirect:'manual'})
  if(![302,303,307].includes(confirmation.status))return info('verify-'+confirmation.status)
  const back=new URL(confirmation.headers.get('location'))
  if(back.origin===site&&back.pathname==='/account')info('account-redirect')
  else if(['https://nurseonyx.com',site].includes(back.origin)&&back.pathname==='/')info('root-redirect')
  else if(['localhost','127.0.0.1'].includes(back.hostname))info('local-redirect')
  else info('other-redirect')
  if(new URLSearchParams(back.hash.slice(1)).get('type')==='signup')info('signup-fragment')
  const result=await send(db+'/auth/v1/token?grant_type=password',json({apikey:api},{email,password}))
  if(!result.ok)return info('login-'+result.status)
  const s=await result.json()
  if(!s.access_token||s.user?.id!==created.id)return info('account-mismatch')
  info('signed-in')
  const attempt=await send(site+'/api/store/enroll',{method:'POST',headers:{Origin:site,Authorization:'Bearer '+s.access_token}})
  if(!attempt.ok)return info('checkout-'+attempt.status)
  const url=new URL((await attempt.json()).url)
  if(url.origin!=='https://checkout.stripe.com')return info('host-mismatch')
  const session=url.pathname.match(/\/(cs_live_[A-Za-z0-9]+)(?:\/|$)/)?.[1]
  if(!session)return info('checkout-reference')
  const resource='https://api.stripe.com/v1/checkout/sessions/'+session
  const headers={Authorization:'Bearer '+stripe}
  const response=await send(resource,{headers})
  if(!response.ok)return info('checkout-read-'+response.status)
  const opened=await response.json()
  if(opened.client_reference_id!==created.id||opened.payment_status!=='unpaid'||opened.status!=='open')return info('checkout-mismatch')
  const closed=await send(resource+'/expire',{method:'POST',headers})
  if(!closed.ok||(await closed.json())?.status!=='expired')return info('close-'+closed.status)
  if(opened.amount_subtotal===4900&&opened.currency==='usd'&&opened.automatic_tax?.enabled===true&&opened.metadata?.sku==='nurseonyx-prep-12m')info('checkout-verified-expired')
  else info('checkout-fields')
 }finally{
  // Only the random identity created and marked by this invocation can reach here.
  const remove=await send(adminURL+'/users/'+created.id,{method:'DELETE',headers:admin})
  info(remove.ok?'temporary-account-removed':'cleanup-'+remove.status)
 }
}
try{await verify()}catch{info('request-failed')}
