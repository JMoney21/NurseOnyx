// Manual release check only. Never send the URL to a browser, use customer
// details, submit a payment method, or issue an entitlement from this script.
import {createHash} from 'node:crypto'
import {available,sessionFields,createCheckoutSession,validCheckoutSession} from '../app/api/store/sales.mjs'
async function check(){
 if(process.argv[2]!=='--create-and-expire')return 'skipped'
 if(!await available())return 'unavailable'
 const key=process.env.NCLEX_STRIPE_KEY.trim(),price=process.env.NCLEX_PRICE_ID.trim()
 const ref='nurseonyx-release-check'
 const body=sessionFields(ref,price)
 // This reference cannot match an account, and this SKU is ignored by fulfillment.
 body.set('metadata[sku]',ref)
 body.set('payment_intent_data[metadata][sku]',ref)
 body.set('expires_at',String((Math.floor(Date.now()/300000)+8)*300))
 const idem=createHash('sha256').update(body.toString()).digest('hex')
 const session=await createCheckoutSession(body,idem)
 if(!/^cs_live_[a-zA-Z0-9]+$/.test(session.id)||session.client_reference_id!==ref||session.metadata?.sku!==ref)return 'unexpected-reference'
 const base='https://api.stripe.com/v1/checkout/sessions/'+session.id
 const options={cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+key}}
 let result='invalid-session'
 try{
  const read=await fetch(base+'?expand[]=line_items&expand[]=payment_intent.latest_charge',{...options,signal:AbortSignal.timeout(9000)})
  if(!read.ok)result='read-'+read.status
  else{
   const s=await read.json()
   if(validCheckoutSession(session,ref)&&s.id===session.id&&s.payment_status==='unpaid'&&s.automatic_tax?.enabled===true&&s.line_items?.data?.[0]?.price?.id===price)result='opened-and-read'
  }
 }finally{
  const close=await fetch(base+'/expire',{...options,method:'POST',signal:AbortSignal.timeout(9000)})
  if(!close.ok||(await close.json()).status!=='expired')result='expiry-unconfirmed'
 }
 return result==='opened-and-read'?result+'-and-expired':result
}
try{console.log('[prep-session] '+await check())}
catch(e){console.log('[prep-session] '+(/^stripe-[a-z0-9-]{1,40}$/.test(e.storeCode)?e.storeCode:'request-failed'))}
