'use strict'
const el=id=>document.getElementById(id)
const {url,key}=JSON.parse(el('config').textContent)
const storageKey='nox-learner'
const say=(id,text)=>{el(id).textContent=text}
const session=()=>JSON.parse(sessionStorage.getItem(storageKey)||'null')
const save=s=>sessionStorage.setItem(storageKey,JSON.stringify(s))
const day=value=>new Date(value).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100)
let user,joining=false,refresh,loadingOrders=false
async function api(path,method='GET',data,token){
 const response=await fetch(url+path,{method,cache:'no-store',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)})
 const result=await response.json().catch(()=>null)
 if(!response.ok)throw Error(response.status===401?'Your session expired. Sign in again.':result?.msg||result?.error_description||'Unable to complete this request. Please try again.')
 return result
}
async function bearer(){
 const s=session()
 if(!s)throw Error('Sign in again.')
 if(!s.refresh_token||!(s.expires_at<Date.now()/1000+60))return s.access_token
 if(!refresh)refresh=api('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:s.refresh_token}).then(fresh=>{
  if(session()?.access_token!==s.access_token)throw Error('Session changed.')
  save(fresh)
  return fresh.access_token
 }).finally(()=>{refresh=null})
 return refresh
}
function profile(){
 const meta=user.user_metadata||{}
 const name=typeof meta.nox_display==='string'?meta.nox_display.trim().slice(0,60):''
 const date=/^\d{4}-\d\d-\d\d$/.test(meta.nox_exam)?meta.nox_exam:''
 el('display').value=name
 el('exam').value=date
 say('hello',name?'Welcome, '+name.split(/\s+/)[0]:'My account')
 say('identity',user.email||'School account')
 say('avatar',(name||user.email||'N').slice(0,1).toUpperCase())
 say('member',user.created_at?'Member since '+day(user.created_at):'')
 const today=new Date()
 const days=(Date.parse(date)-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000
 say('countdown',!Number.isFinite(days)?'Set an exam date':days===0?'Exam day':days<0?'Update your exam date':days+' day'+(days===1?'':'s')+' to go')
 say('target',el('exam').value?'NCLEX target · '+day(date+'T12:00:00'):'See how much study time you have left.')
}
function course(a){
 const active=a.access===true,reserved=a.seat===true,progress=a.rev>0
 say('badge',active?'Active':reserved?'Reserved':'Free preview')
 say('description',active?'Your course is available. Review lessons, build a quiz or revisit missed questions.':reserved?'Your seat is reserved. The full course will open after faculty review.':'No active course yet. Try three questions while faculty review the full bank.')
 say('course',active?(progress?'Resume course →':'Start course →'):'Try free questions →')
 el('course').href=active?'/learn':'/products#quiz'
 say('sync',progress?'Study progress saved':a.admin?'Faculty workspace':'Your learning account')
 say('detail',progress?'Your saved work is linked to this account.':a.admin?'Open the portal to manage course access.':'Use this same sign-in for your course and saved work.')
}
async function purchases(){
 if(loadingOrders)return
 loadingOrders=true
 const root=el('records')
 say('records','Checking your purchases…')
 try{
  const r=await fetch('/api/store/history',{cache:'no-store',headers:{Authorization:'Bearer '+await bearer()}})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!data.configured)return say('records','Online receipts are not connected yet. Your course access is shown under My courses.')
  say('records',(data.sandbox?'Test transactions only. These do not activate courses. ':'')+(data.orders.length?'Recent payments may take a few minutes to appear.':'No completed purchases found.'))
  for(const order of data.orders){
   const row=document.createElement('div')
   row.className='purchase'
   const info=document.createElement('div')
   const title=document.createElement('strong')
   title.textContent='NCLEX-RN® Prep · '+money(order.amount)
   const detail=document.createElement('p')
   detail.textContent=day(order.date*1000)+' · #'+order.number+(order.refunded?' · '+money(order.refunded)+' refunded':' · Paid')
   info.append(title,detail);row.append(info)
   if(order.receipt){
    const link=document.createElement('a')
    link.href=order.receipt;link.textContent='Receipt ↗';link.target='_blank';link.rel='noopener noreferrer'
    row.append(link)
   }
   root.append(row)
  }
  if(data.more)root.append('Showing the latest 100 purchases.')
 }catch{say('records','Receipts could not load. Select Purchases to try again.')}
 finally{loadingOrders=false}
}
function view(id){
 for(const b of document.querySelectorAll('[data-view]')){
  const active=b.dataset.view===id
  b.setAttribute('aria-pressed',String(active))
  el(b.dataset.view).hidden=!active
 }
 if(id==='orders')purchases()
}
async function openAccount(){
 const token=await bearer()
 user=await api('/auth/v1/user','GET',undefined,token)
 const a=await api('/rest/v1/rpc/nox_learn','POST',{cmd:{op:'read'}},token)
 if(!user.id||a.id!==user.id)throw Error('Please sign in again.')
 profile();course(a);view(location.hash==='#orders'?'orders':'courses')
 el('auth').hidden=true;el('desk').hidden=false;el('logout').hidden=false;say('notice','')
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>view(b.dataset.view)
el('edit').onclick=el('avatar').onclick=()=>view('profile')
el('switch').onclick=()=>{
 joining=!joining
 say('authTitle',joining?'Create your account':'Welcome back')
 say('switch',joining?'Already registered? Sign in':'Create an account')
 say('submit',joining?'Create account →':'Sign in →')
 el('password').autocomplete=joining?'new-password':'current-password'
 say('notice','')
}
el('credentials').onsubmit=async e=>{
 e.preventDefault()
 el('submit').disabled=true;say('notice','Please wait…')
 try{
  const s=await api(joining?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email:el('email').value.trim(),password:el('password').value})
  el('password').value=''
  if(!s.access_token){if(joining)el('switch').click();return say('notice','Check your email to confirm your account, then sign in.')}
  save(s);await openAccount()
 }catch(error){say('notice',error.message)}
 finally{el('submit').disabled=false}
}
el('preferences').onsubmit=async e=>{
 e.preventDefault()
 const button=e.submitter||el('preferences').querySelector('button')
 button.disabled=true;say('saved','Saving…')
 try{
  const result=await api('/auth/v1/user','PUT',{data:{nox_display:el('display').value.trim(),nox_exam:el('exam').value}},await bearer())
  if(result.id!==user.id)throw Error('Account changed. Reload to continue.')
  user=result;profile();say('saved','Changes saved')
 }catch(error){say('saved',error.message)}
 finally{button.disabled=false}
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(user.id);say('copy','Account ID copied')}catch{say('copy',user.id)}}
el('logout').onclick=async()=>{
 const s=session();sessionStorage.removeItem(storageKey);el('desk').hidden=true
 if(s&&!s.borrowed)await api('/auth/v1/logout?scope=local','POST',{},s.access_token).catch(()=>{})
 location.replace('/account')
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
if(session())openAccount().catch(error=>{el('auth').hidden=false;say('notice',error.message)})
else{el('auth').hidden=false;say('notice','')}
