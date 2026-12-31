import {createHmac,timingSafeEqual,createHash} from 'node:crypto'
export const sku='nurseonyx-prep-12m'
const origin='https://www.nurseonyx.com'
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const options=()=>({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
export const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
function config(){
 const {NCLEX_STRIPE_KEY:key,NCLEX_PRICE_ID:price,NCLEX_WEBHOOK_SECRET:secret,SUPABASE_STORE_SECRET:service,NEXT_PUBLIC_SUPABASE_URL:db,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:anon}=process.env
 return {key,price,secret,service:service||process.env.SUPABASE_SERVICE_ROLE_KEY,db,anon}
}
async function stripe(path,body,idem){
 const headers={Authorization:'Bearer '+config().key}
 if(idem)headers['Idempotency-Key']=idem
 const r=await fetch('https://api.stripe.com/v1/'+path,{...options(),method:body?'POST':'GET',headers,body})
 if(!r.ok)throw Error('Stripe unavailable')
 return r.json()
}
export async function available(){
 const {key,price,secret,service,db,anon}=config()
 if(process.env.NCLEX_SALES!=='enabled'||!db||!anon||!service||!secret?.startsWith('whsec_')||
    !/^(sk|rk)_live_/.test(key)||!/^price_[a-zA-Z0-9]+$/.test(price))return false
 try{
  const r=await fetch(db+'/rest/v1/rpc/nox_store_ready',{...options(),headers:{apikey:anon}})
  if(!r.ok||await r.json()!==true)return false
  const p=await stripe('prices/'+price+'?expand[]=product')
  return p.livemode===true && p.active===true && p.id===price && p.unit_amount===4900 &&
    p.type==='one_time' && p.currency==='usd' && p.tax_behavior==='exclusive' &&
    p.product?.active===true && p.product.metadata?.sku===sku && p.product.tax_code==='txcd_20060058'
 }catch{return false}
}
export async function enroll(req){
 const {db,anon,price}=config()
 const Authorization=req.headers.get('authorization')
 if(req.headers.get('origin')!==origin||!Authorization?.startsWith('Bearer '))return reply({},403)
 if(!await available())return reply({available:false},409)
 try{
  const auth=await fetch(db+'/rest/v1/rpc/nox_learn',{...options(),method:'POST',headers:{apikey:anon,Authorization,'Content-Type':'application/json'},body:JSON.stringify({cmd:{op:'read'}})})
  if(!auth.ok)return reply({},401)
  const {id,access,seat,suspended}=await auth.json()
  if(!uuid.test(id)||suspended===true||access!==false||seat!==false)return reply({existing:true},409)
  const body=new URLSearchParams({mode:'payment',client_reference_id:id,'metadata[sku]':sku,
   'payment_intent_data[metadata][learner]':id,'payment_intent_data[metadata][sku]':sku,
   'line_items[0][price]':price,'line_items[0][quantity]':'1',
   'payment_method_types[0]':'card','automatic_tax[enabled]':'true',billing_address_collection:'required',
   success_url:origin+'/account?payment=return',cancel_url:origin+'/account?payment=cancel'})
  const idem=createHash('sha256').update(body.toString()+Math.floor(Date.now()/86400000)).digest('hex')
  const s=await stripe('checkout/sessions',body,idem)
  if(s.livemode!==true||s.status!=='open'||s.amount_subtotal!==4900||s.client_reference_id!==id||
     s.currency!=='usd'||new URL(s.url).origin!=='https://checkout.stripe.com')throw Error()
  return reply({url:s.url})
 }catch{return reply({},503)}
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
