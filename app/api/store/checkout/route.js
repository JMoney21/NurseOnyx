import { createHash } from 'node:crypto'

export const runtime = 'nodejs'
const reply = (data, status=200) => Response.json(data, {
  status, headers: {'Cache-Control':'private, no-store'}
})
const product = 'nurseonyx-prep-12m'
const price = 4900
const testPrice = 'price_1UqjGVFJFyRZq33kUajB5moD'

// Only an explicitly configured test learner can reach the Stripe sandbox.
export async function POST(req) {
  const {STRIPE_TEST_SECRET_KEY:key, STORE_TEST_USER_ID:uid, STORE_TEST_ORIGIN:origin,
    NEXT_PUBLIC_SUPABASE_URL:db, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:anon} = process.env
  if (!key?.startsWith('sk_test_') || !uid || !db || !anon || !origin ||
      !/^https:\/\/[a-z0-9.-]+$/.test(origin)) return reply({},404)
  const Authorization = req.headers.get('authorization')
  if (req.headers.get('origin') !== origin || !Authorization?.startsWith('Bearer ')) return reply({},403)
  try {
    const auth = await fetch(db+'/auth/v1/user', {
      headers:{apikey:anon,Authorization}, cache:'no-store', signal:AbortSignal.timeout(6000)
    })
    if (!auth.ok || (await auth.json()).id !== uid) return reply({},403)
    const body = await req.json().catch(()=>null)
    if (body?.action==='check') return reply({sandbox:true})
    const api = 'https://api.stripe.com/v1/checkout/sessions'
    const headers = {Authorization:'Bearer '+key}
    const options = {cache:'no-store', headers, signal:AbortSignal.timeout(10000), redirect:'error'}
    if (body?.action==='verify') {
      if (!/^cs_test_[A-Za-z0-9]{1,200}$/.test(body.session)) return reply({},400)
      const result = await fetch(api+'/'+body.session+'?expand[]=line_items',options)
      if (!result.ok) return reply({},502)
      const s = await result.json()
      const tax = s.total_details?.amount_tax
      if (!Number.isSafeInteger(tax) || tax<0 || s.automatic_tax?.enabled!==true ||
          s.automatic_tax.status!=='complete' || s.amount_subtotal!==price ||
          s.line_items?.data?.length!==1 || s.line_items.has_more ||
          s.line_items.data[0].price?.id!==testPrice || s.line_items.data[0].quantity!==1 ||
          s.id!==body.session || s.livemode!==false || s.client_reference_id!==uid ||
          s.metadata?.sku!==product || s.currency!=='usd' || s.amount_total!==price+tax ||
          s.mode!=='payment') return reply({},403)
      return reply({verified:s.status==='complete' && s.payment_status==='paid'})
    }
    if (body?.action!=='start') return reply({},400)
    const fields = new URLSearchParams({
      mode:'payment', 'payment_intent_data[metadata][learner]':uid, 'payment_intent_data[metadata][sku]':product, client_reference_id:uid,'metadata[sku]':product,
      'automatic_tax[enabled]':'true',billing_address_collection:'required',
      'line_items[0][price]':testPrice,
      'line_items[0][quantity]':'1',
      success_url:origin+'/learn?test_session={CHECKOUT_SESSION_ID}',
      cancel_url:origin+'/learn?test_cancel=1'
    })
    headers['Idempotency-Key'] = createHash('sha256').update(fields.toString()+Math.floor(Date.now()/60000)).digest('hex')
    const result = await fetch(api,{...options,method:'POST',body:fields})
    if (!result.ok) return reply({},502)
    const s = await result.json()
    if (s.livemode!==false || !s.id?.startsWith('cs_test_') ||
        new URL(s.url).origin!=='https://checkout.stripe.com') return reply({},502)
    return reply({url:s.url})
  } catch { return reply({},503) }
}
