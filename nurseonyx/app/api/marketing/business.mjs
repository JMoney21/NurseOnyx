// Separate server-only channel. Never retry through the opt-in sender.
export function businessReady(env=process.env){
 return Boolean(env.VERCEL_ENV==='production'&&env.NOX_MAIL_ENABLED==='yes'&&
  env.NOX_MAIL_ADDRESS?.trim()&&env.NOX_B2B_ENABLED==='yes'&&env.SENDCOREX_API_KEY?.trim())
}
export async function sendBusiness(message){
 if(!businessReady())throw Error('Business sender disabled')
 const {to,replyTo,subject,html,headers,token}=message
 const res=await fetch('https://mail.sendcorex.com/v3.0/send',{
  method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000),
  headers:{Authorization:process.env.SENDCOREX_API_KEY,'Content-Type':'application/json','Idempotency-Key':'nox-'+token},
  body:JSON.stringify({to:to[0],from:replyTo,senderName:'Jamie Vaughn | NurseOnyx',replyTo,subject,body:html,
   headers,transactional:false,ignoreHardBounce:false,retryRateLimited:0,retryUnavailable:0})
 })
 if(res.ok){
  const result=await res.json()
  if(result.success===true&&result.id)return {status:'Accepted',provider:'sendcorex:'+result.id}
 }
 return {status:[400,401,402,404,422,429].includes(res.status)?'Rejected':'Unknown',provider:null}
}
