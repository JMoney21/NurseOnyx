// The owner downloads a private edition. Never publish paid content as static assets.
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(data,status=200)=>Response.json(data,{headers,status})
export async function POST(request){
  const db=process.env.NEXT_PUBLIC_SUPABASE_URL
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const Authorization=request.headers.get('authorization')
  if(!Authorization?.startsWith('Bearer '))return reply(null,401)
  if(!db||!key)return reply(null,503)
  const kit=new URL(request.url).searchParams.get('product')==='kit'
  try{
    const r=await fetch(db+'/rest/v1/rpc/nox_study_materials',{
      method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{apikey:key,Authorization,'Content-Type':'application/json'},body:'{}'
    })
    if(!r.ok)return reply(null,r.status===401||r.status===403?r.status:503)
    const items=await r.json()
    if(!items)return reply(null,403)
    const cards=Array.from({length:10},(_,i)=>items['deck'+(i+1)]).flat()
    if(cards.length!==200||cards.some(c=>c?.length!==6)||items.refs?.length!==200||
       new Set(cards.map(c=>c[0])).size!==200||!items.refs.every(n=>/^a[0-9]+$/.test(n)))return reply(null,503)
    const {refs,sources,guide,sheets,badges,math}=items
    if(!Array.isArray(sources)||kit&&(guide?.length!==16||sheets?.length!==6||badges?.length!==8||math?.flatMap(x=>x[3]).length!==100))return reply(null,503)
    return reply({cards,refs,sources,...kit?{guide,sheets,badges,math}:{}})
  }catch{return reply(null,503)}
}
