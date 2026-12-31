import {createHmac,timingSafeEqual,createHash} from 'node:crypto'
export const sku='nurseonyx-prep-12m'
const origin='https://www.nurseonyx.com'
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const options=()=>({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
export const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
function config(){
 const {NCLEX_STRIPE_KEY:key,NCLEX_PRICE_ID:price,NCLEX_WEBHOOK_SECRET:secret,SUPABASE_STORE_SECRET:service,NEXT_PUBLIC_SUPABASE_URL:db,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:anon}=process.env
 return {key:key?.trim(),price:price?.trim(),secret:secret?.trim(),service:(service||process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim(),db:db?.trim().replace(/\/$/,''),anon:anon?.trim()}
}
async function stripe(path,body,idem){
 const headers={Authorization:'Bearer '+config().key}
 if(idem)headers['Idempotency-Key']=idem
 if(body)headers['Content-Type']='application/x-www-form-urlencoded'
 const r=await fetch('https://api.stripe.com/v1/'+path,{...options(),method:body?'POST':'GET',headers,body})
 if(!r.ok){
  // Log only a bounded category. Stripe error messages can contain credentials.
  let code='stripe-'+r.status
  const error=(await r.json().catch(()=>null))?.error
  const message=error?.message||''
  if(r.status===403){
   if(/rak_checkout_session_write|checkout.sessions.write/i.test(message))code='stripe-checkout-write'
   else if(/rak_checkout_session_read/i.test(message))code='stripe-checkout-read'
   else if(/rak_price_read/i.test(message))code='stripe-price-permission'
   else if(/rak_product_read/i.test(message))code='stripe-product-permission'
   else if(/rak_payment_intent|payment.intent/i.test(message))code='stripe-payment-permission'
   else if(/rak_tax|automatic.tax|stripe tax/i.test(message))code='stripe-tax-permission'
  }else if(r.status===400){
   if(/automatic_tax|automatic tax|stripe tax|tax settings|head office|origin address/i.test(message))code='stripe-tax-setup'
   else if(/no valid payment method|no payment method|no supported payment method|not enabled|not activated/i.test(message))code='stripe-method-inactive'
   else if(/payment.method|card payments/i.test(message)){
    code='stripe-payment-method'
    if(/restricted|permission|key does not have/i.test(message))code='stripe-method-permission'
    else if(/incompatible|may not|cannot|can't|support/i.test(message))code='stripe-method-incompatible'
    else if(/invalid|unknown/i.test(message))code='stripe-method-invalid'
   }
   else if(/urlencoded|content.type/i.test(message))code='stripe-format'
   else if(error?.param==='line_items[0][price]')code='stripe-price'
   else if(error?.code==='parameter_unknown')code='stripe-parameter'
   else if(error?.code==='resource_missing')code='stripe-resource'
  }
  throw Object.assign(Error('Stripe unavailable'),{storeCode:code})
 }
 return r.json()
}
// No credentials, provider responses or learner information in diagnostics.
function closed(reason){
 console.warn('[nox-enrollment] '+reason)
 return reason
}
async function checkEnrollment(){
 const {key,price,secret,service,db,anon}=config()
 if(process.env.NCLEX_SALES?.trim()!=='enabled')return 'sales-paused'
 if(!db||!anon||!service)return closed('account-configuration')
 if(!secret?.startsWith('whsec_'))return closed('webhook-configuration')
 if(!/^(sk|rk)_live_/.test(key))return closed(!key?'key-missing':/^pk_/.test(key)?'public-key':/^(rk|sk)_test_/.test(key)?'test-key':'key-format')
 if(!/^price_[a-zA-Z0-9]+$/.test(price))return closed('price-format')
 let stage='catalog'
 try{
  const r=await fetch(db+'/rest/v1/rpc/nox_store_ready',{...options(),headers:{apikey:anon}})
  if(!r.ok)return closed('catalog-'+r.status)
  if(await r.json()!==true)return closed('catalog-or-review-paused')
  stage='stripe'
  const p=await stripe('prices/'+price+'?expand[]=product')
  if(p.livemode!==true||p.active!==true||p.id!==price||p.unit_amount!==4900||
    p.type!=='one_time'||p.currency!=='usd'||p.tax_behavior!=='exclusive')return closed('price-mismatch')
  if(p.product?.active!==true||p.product.metadata?.sku!==sku)return closed('product-mismatch')
  if(p.product.tax_code!=='txcd_20060058')return closed('product-tax-mismatch')
  return null
 }catch(err){
  return closed(err?.storeCode||stage+'-unreachable')
 }
}
export async function available(){
 return (await checkEnrollment())===null
}

// Anonymous shoppers only receive a boolean. Verify the signed-in owner on
// the server before adding a short, predefined troubleshooting message.
const instructions={
 'test-key':'Stripe is in test mode for this checkout. In the live NurseOnyx account, create a restricted key starting with rk_live_, replace NCLEX_STRIPE_KEY in Vercel Production and redeploy.',
 'public-key':'This checkout needs a restricted server key starting with rk_live_. Replace the publishable key in Vercel Production and redeploy.',
 'key-format':'Check the server key format. Copy the entire restricted live key directly from Stripe into Vercel Production.',
 'key-missing':'Add NCLEX_STRIPE_KEY to Vercel Production and redeploy.',
 'sales-paused':'New enrollment is paused by the production sales switch.',
 'webhook-configuration':'Check the signing secret for the active live Stripe webhook in Vercel Production.',
 'catalog-or-review-paused':'Confirm the reviewed course is active and its published listing is $49.',
 'stripe-401':'Stripe rejected authentication. Check that the configured live key is active.',
 'stripe-403':'Check the restricted key permissions for the live account.',
 'stripe-product-permission':'Enable Products read access for the live Stripe key.',
 'stripe-price-permission':'Enable Prices read access for the live Stripe key.',
 'stripe-404':'Confirm the price and the key belong to the same live Stripe account.',
 'price-mismatch':'Check the live one-time USD price, tax behavior and $49 amount.',
 'product-tax-mismatch':'Verify the Stripe product tax category for the self-study course.',
 'product-mismatch':'Verify the live Stripe product is active and has the NCLEX SKU.'
}
export async function enrollmentStatus(request){
 const code=await checkEnrollment()
 const response={available:code===null}
 const Authorization=request?.headers.get('authorization')
 if(!code||!Authorization?.startsWith('Bearer '))return reply(response)
 const {db,anon}=config()
 if(!db||!anon)return reply(response)
 try{
  const verified=await fetch(db+'/rest/v1/rpc/nox_my_admin',{...options(),method:'POST',
   headers:{Authorization,apikey:anon,'Content-Type':'application/json'},body:'{}'})
  if(verified.ok&&(await verified.json())?.owner===true){
   response.guidance=Object.hasOwn(instructions,code)?instructions[code]:'Check the production deployment logs for the failed enrollment check.'
  }
 }catch{ /* Keep the public result when the owner session cannot be verified. */ }
 return reply(response)
}
// Live checkout and the manually invoked, unpublished release check share the
// same request encoding, price, tax settings, metadata and return destinations.
export function sessionFields(id,price){
 return new URLSearchParams({mode:'payment',client_reference_id:id,'metadata[sku]':sku,
   'payment_intent_data[metadata][learner]':id,'payment_intent_data[metadata][sku]':sku,
   'line_items[0][price]':price,'line_items[0][quantity]':'1',
   // Stripe selects eligible methods enabled in the merchant dashboard.
   'automatic_tax[enabled]':'true',billing_address_collection:'required',
   success_url:origin+'/account?payment=return',cancel_url:origin+'/account?payment=cancel#enroll'})
}
export async function createCheckoutSession(body,idem){
 return stripe('checkout/sessions',body,idem)
}
export function validCheckoutSession(s,id){
 return s?.livemode===true&&s.status==='open'&&s.amount_subtotal===4900&&s.client_reference_id===id&&
  s.currency==='usd'&&typeof s.url==='string'&&/^https:\/\/checkout\.stripe\.com\//.test(s.url)&&new URL(s.url).origin==='https://checkout.stripe.com'
}
function problem(reason,status,category){
 console.warn('[nox-checkout] '+reason)
 return reply({error:category},status)
}
export async function enroll(req){
 const {db,anon,price}=config()
 const Authorization=req.headers.get('authorization')
 if(req.headers.get('origin')!==origin)return problem('origin',403,'origin')
 if(!Authorization?.startsWith('Bearer '))return reply({error:'signin'},401)
 if(!await available())return reply({available:false,error:'closed'},409)
 let stage='account'
 try{
  const auth=await fetch(db+'/rest/v1/rpc/nox_learn',{...options(),method:'POST',headers:{apikey:anon,Authorization,'Content-Type':'application/json'},body:JSON.stringify({cmd:{op:'read'}})})
  if(!auth.ok)return auth.status===401||auth.status===403?reply({error:'signin'},401):problem('account-service',503,'account')
  const {id,access,seat,suspended}=await auth.json()
  if(!uuid.test(id)||typeof access!=='boolean'||typeof seat!=='boolean')return problem('account-shape',503,'account')
  if(suspended===true||access||seat)return reply({existing:true,error:suspended?'paused':access?'active':'reserved'},409)
  stage='stripe'
  const body=sessionFields(id,price)
  const idem=createHash('sha256').update(body.toString()+Math.floor(Date.now()/86400000)).digest('hex')
  const s=await createCheckoutSession(body,idem)
  if(!validCheckoutSession(s,id))return problem('session-response',502,'unavailable')
  return reply({url:s.url})
 }catch(e){
  return problem(e?.storeCode||stage+'-unreachable',503,stage==='account'?'account':'unavailable')
 }
}
function authentic(raw,header,secret){
 const fields=(header||'').split(',').map(x=>x.trim().split('='))
 const time=fields.find(([k])=>k==='t')?.[1]
 if(!/^\d+$/.test(time)||Math.abs(Date.now()/1000-Number(time))>300)return false
 const expected=createHmac('sha256',secret).update(time+'.'+raw).digest()
 return fields.some(([k,v])=>k==='v1' && /^[a-f0-9]{64}$/.test(v) && timingSafeEqual(expected,Buffer.from(v,'hex')))
}
export async function webhook(req){
 const {secret,service,db,key,price}=config()
 // Continue honoring verified transactions and refunds even while new sales are paused.
 if(!secret?.startsWith('whsec_')||!service||!db||!/^(sk|rk)_live_/.test(key)||!price)return reply({},503)
 const raw=await req.text()
 if(!authentic(raw,req.headers.get('stripe-signature'),secret))return reply({},400)
 try{
  const e=JSON.parse(raw),obj=e.data.object
  const refund=e.type==='charge.refunded'
  if(e.livemode!==true||obj.metadata?.sku!==sku||(!refund&&!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type)))return reply({ignored:true})
  if(!refund&&obj.payment_status!=='paid')return reply({ignored:true})
  let sessionId=obj.id
  if(refund){
   if(!/^pi_[a-zA-Z0-9]+$/.test(obj.payment_intent))return reply({},400)
   sessionId=(await stripe('checkout/sessions?payment_intent='+obj.payment_intent)).data[0]?.id
  }
  if(!/^cs_live_[a-zA-Z0-9]+$/.test(sessionId))return reply({},400)
  const s=await stripe('checkout/sessions/'+sessionId+'?expand[]=line_items&expand[]=payment_intent.latest_charge')
  const item=s.line_items?.data?.[0],pi=s.payment_intent,c=pi?.latest_charge,uid=s.client_reference_id,tax=s.total_details?.amount_tax
  if(s.id!==sessionId||!uuid.test(uid)||s.livemode!==true||s.mode!=='payment'||s.status!=='complete'||
     s.payment_status!=='paid'||s.metadata?.sku!==sku||s.currency!=='usd'||s.amount_subtotal!==4900||
     !Number.isSafeInteger(tax)||tax<0||s.amount_total!==4900+tax||s.automatic_tax?.status!=='complete'||
     !s.automatic_tax.enabled||s.line_items?.data?.length!==1||s.line_items.has_more||item.quantity!==1||
     item.price?.id!==price||pi?.status!=='succeeded'||pi.metadata?.learner!==uid||pi.metadata?.sku!==sku||
     pi.amount_received!==s.amount_total||c?.paid!==true||c.payment_intent!==pi.id||c.livemode!==true||
     (refund&&(obj.id!==c.id||obj.payment_intent!==pi.id)))return reply({},422)
  const headers={apikey:service,'Content-Type':'application/json'}
  if(!service.startsWith('sb_secret_'))headers.Authorization='Bearer '+service
  const r=await fetch(db+'/rest/v1/rpc/nox_record_prep',{...options(),method:'POST',headers,
    body:JSON.stringify({p_payment:pi.id,p_uid:uid,p_time:c.created,p_refunded:c.refunded===true||c.amount_refunded>=c.amount})})
  return r.ok?reply({received:true}):reply({},503)
 }catch{return reply({},503)}
}
