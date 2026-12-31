export const dynamic = 'force-dynamic'
const reply = (data,status=200)=> Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const validId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// Read-only. A payment is never a substitute for the learning portal's access checks.
export async function GET(request){
  const {NEXT_PUBLIC_SUPABASE_URL:db,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:publicKey,
    STORE_HISTORY_READ_KEY:historyKey,NCLEX_STRIPE_KEY:liveKey,STRIPE_TEST_SECRET_KEY:testKey,STORE_TEST_USER_ID:testId}=process.env
  const Authorization=request.headers.get('authorization')
  if(!Authorization?.startsWith('Bearer '))return reply({},401)
  if(!db||!publicKey)return reply({},503)
  try{
    const options={cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)}
    const auth=await fetch(db+'/auth/v1/user',{...options,headers:{apikey:publicKey,Authorization}})
    if(!auth.ok)return reply({},auth.status>=500?503:401)
    const {id}=await auth.json()
    if(!validId.test(id))return reply({},401)
    const readKey=(historyKey||liveKey)?.trim()
    const sandbox=!readKey && id===testId && testKey?.startsWith('sk_test_')
    const key=sandbox?testKey:readKey
    if(!sandbox && !/^(rk|sk)_live_/.test(key))return reply({configured:false})
    const args=new URLSearchParams({query:"metadata['learner']:'"+id+"' AND metadata['sku']:'nurseonyx-prep-12m' AND status:'succeeded'",limit:'100','expand[]':'data.latest_charge'})
    const res=await fetch('https://api.stripe.com/v1/payment_intents/search?'+args,{...options,headers:{Authorization:'Bearer '+key}})
    if(!res.ok)return reply({},503)
    const result=await res.json()
    const orders=[]
    for(const p of result.data){
      const c=p.latest_charge
      if(p.livemode!==!sandbox || p.status!=='succeeded'||p.currency!=='usd'||p.metadata?.learner!==id||
        p.metadata?.sku!=='nurseonyx-prep-12m'||!c?.paid||c.payment_intent!==p.id)continue
      const receipt=/^https:\/\/pay\.stripe\.com\/receipts\//.test(c.receipt_url)?c.receipt_url:null
      orders.push({number:p.id.slice(-8),date:c.created,amount:p.amount_received,refunded:c.amount_refunded,receipt})
    }
    return reply({configured:true,sandbox:Boolean(sandbox),orders,more:result.has_more})
  }catch{return reply({},503)}
}
