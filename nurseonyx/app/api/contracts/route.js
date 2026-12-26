import agreements from './agreements.js'
export const dynamic='force-dynamic'
export async function GET(request){
 const headers={'Cache-Control':'private, no-store'}
 const deny=status=>new Response(null,{status,headers})
 const authorization=request.headers.get('authorization')
 if(!authorization?.startsWith('Bearer '))return deny(401)
 try{
  const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/rpc/nox_learn',{
   method:'POST',cache:'no-store',headers:{authorization,apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({cmd:{op:'read'}})
  })
  if(!response.ok)return deny(response.status===401?401:403)
  const actor=await response.json()
  if(actor?.owner!==true||!actor.id)return deny(403)
  return Response.json({id:actor.id,agreements},{headers})
 }catch{return deny(503)}
}
