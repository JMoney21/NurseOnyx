'use strict'
const el=id=>document.getElementById(id)
const {url,key}=JSON.parse(el('config').textContent)
const storageKey='nox-learner'
const signupKey='nox-signup-return'
const confirmPath='/auth/v1/signup?redirect_to='+encodeURIComponent('https://www.nurseonyx.com/account')
function afterSignup(email,immediate){
 const enroll=location.hash==='#enroll'
 try{sessionStorage.setItem(signupKey,JSON.stringify({email,enroll,until:Date.now()+30*60*1000}))}catch{}
 // Leave the credentials behind and load the login screen in its default mode.
 location.replace('/account?signup='+(immediate?'created':'pending')+(enroll?'#enroll':''))
}
function signupMessage(){
 const hash=location.hash||''
 const awaiting=location.search==='?signup=pending'
 const created=location.search==='?signup=created'
 const confirmed=location.search==='?signup=confirmed'||/(?:^#|&)type=signup(?:&|$)/.test(hash)
 const expired=location.search==='?signup=expired'||/^#(?:error=|error_code=)/.test(hash)
 if(!awaiting&&!created&&!confirmed&&!expired)return
 let pending=null
 try{pending=JSON.parse(sessionStorage.getItem(signupKey)||'null')}catch{}
 if(!pending?.until||pending.until<Date.now())pending=null
 const enroll=hash==='#enroll'||pending?.enroll===true
 // Do not keep email confirmation credentials in history, redirects or storage.
 window.history.replaceState(null,'','/account'+(enroll?'#enroll':''))
 if(!pending||created||confirmed||expired)sessionStorage.removeItem(signupKey)
 if(session())return
 if(pending?.email)el('email').value=pending.email
 say('authTitle','Sign in')
 say('accountHint',expired?'This confirmation link is invalid or has expired. Try signing in if you already confirmed your email.':awaiting?'Check your inbox. Open the confirmation link, then sign in below.':created?'Your account is ready. Sign in with your email and password.':'Sign in with the email and password you used to register.')
 say('loginMessage',expired?'Confirmation link expired':awaiting?'One more step':created?'Account created':'Email confirmation received')
 el('loginMessage').hidden=false
 if(pending?.email)el('password').focus?.({preventScroll:true})
}
const say=(id,text)=>{el(id).textContent=text}
const session=()=>JSON.parse(sessionStorage.getItem(storageKey)||'null')
const save=s=>sessionStorage.setItem(storageKey,JSON.stringify(s))
const day=value=>new Date(value).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100)
let user,joining=false,refresh,loadingOrders=false
async function api(path,method='GET',data,token){
 const response=await fetch(url+path,{method,cache:'no-store',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)})
 const result=await response.json().catch(()=>null)
 if(!response.ok&&result?.error_code==='email_not_confirmed')throw Error('Confirm your email using the link in your inbox, then sign in.')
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
 if(a.suspended&&!a.owner){say('badge','Paused');say('description','NCLEX Prep access is paused. Contact support for assistance.');say('course','Contact support');el('course').href='mailto:jamie@nurseonyx.com';say('sync','Account linked');say('detail','Your saved work is retained.');return}
 const active=a.access===true,reserved=a.seat===true,progress=a.rev>0
 say('badge',active?'Active':reserved?'Reserved':'Free preview')
 say('description',active?'Your course is available. Review lessons, build a quiz or revisit missed questions.':reserved?'Your seat is reserved. Course access is temporarily unavailable. Contact support if you need help.':'No active course yet. Try three questions and review the explanations.')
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
 if(id==='sales' && !el('ownerTab').hidden)window.openSales?.()
 if(id==='contracts' && !el('ownerTab').hidden)window.contractDesk?.()
 if(id==='marketing' && !el('ownerTab').hidden)window.openMarketing?.()
 if(id==='manage' && !el('ownerTab').hidden)loadProducts()
}
async function openAccount(){
 const token=await bearer()
 user=await api('/auth/v1/user','GET',undefined,token)
 const a=await api('/rest/v1/rpc/nox_learn','POST',{cmd:{op:'read'}},token)
 if(!user.id||a.id!==user.id)throw Error('Please sign in again.')
 el('salesTab').hidden=el('contractTab').hidden=el('marketingTab').hidden=el('ownerTab').hidden=a.owner!==true
 profile();course(a);checkoutOptions(a).catch(()=>say('paymentStatus','Could not check enrollment. Please refresh or contact support.'));view(a.owner===true && location.hash==='#sales'?'sales':a.owner===true && location.hash==='#contracts'?'contracts':a.owner===true && location.hash==='#marketing'?'marketing':a.owner===true && location.hash==='#manage'?'manage':location.hash==='#orders'?'orders':'courses')
 el('auth').hidden=true;el('desk').hidden=false;el('logout').hidden=false;say('notice','')
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>view(b.dataset.view)
el('edit').onclick=el('avatar').onclick=()=>view('profile')
el('switch').onclick=()=>{
 if(el('submit').disabled)return
 joining=!joining
 el('loginMessage').hidden=true
 say('accountHint',joining?'Use an email you can access. We’ll send a confirmation link.':location.hash==='#enroll'?'Sign in to continue to NCLEX-RN® Prep.':'Sign in with your email and password.')
 say('authTitle',joining?'Create your account':'Welcome back')
 say('switch',joining?'Already registered? Sign in':'Create an account')
 say('submit',joining?'Create account →':'Sign in →')
 el('password').autocomplete=joining?'new-password':'current-password'
 say('notice','')
}
el('credentials').onsubmit=async e=>{
 e.preventDefault()
 if(el('submit').disabled)return
 const creating=joining,email=el('email').value.trim()
 el('submit').disabled=true;el('switch').disabled=true;say('notice','Please wait…')
 try{
  const s=await api(creating?confirmPath:'/auth/v1/token?grant_type=password','POST',{email,password:el('password').value})
  el('password').value=''
  if(creating)return afterSignup(email,!!s?.access_token)
  if(!s?.access_token)throw Error('Sign in again after confirming your email.')
  sessionStorage.removeItem(signupKey)
  save(s);await openAccount()
 }catch(error){say('notice',error.message)}
 finally{el('submit').disabled=false;el('switch').disabled=false}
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
if(location.hash==='#enroll')say('accountHint','Sign in or create an account for NCLEX-RN® Prep. We’ll check for existing school access before you pay.')
if(!session())el('auth').hidden=false
signupMessage()
if(session())openAccount().catch(error=>{el('auth').hidden=false;say('notice',error.message)})
else{el('auth').hidden=false;say('notice',location.search==='?signin=expired'?'Your session expired. Sign in again to continue enrollment.':'')}

let catalog=[],editing=null,saving=false
const productsPath='/rest/v1/nox_products'
function renderProducts(){
 const rows=el('catalogRows')
 const term=el('findProduct').value.trim().toLowerCase()
 rows.replaceChildren()
 for(const item of catalog){
  if(!(item.name+' '+item.category).toLowerCase().includes(term))continue
  const row=document.createElement('div'),info=document.createElement('div'),label=document.createElement('strong'),note=document.createElement('p'),edit=document.createElement('button')
  row.className='purchase'
  label.textContent=item.name
  note.textContent=[item.category,money(item.cents),item.published?'Published':'Draft'].join(' · ')
  edit.textContent='Edit'
  edit.className='link'
  edit.setAttribute('aria-label','Edit '+item.name)
  edit.onclick=()=>editProduct(item)
  info.append(label,note);row.append(info,edit);rows.append(row)
 }
 if(!rows.childElementCount)rows.textContent='No products found.'
}
async function loadProducts(){
 say('catalogStatus','Loading products…')
 try{
  catalog=await api(productsPath+'?order=id.desc','GET',undefined,await bearer())
  renderProducts()
  say('catalogStatus',catalog.length+' products · '+catalog.filter(p=>p.published).length+' published')
 }catch{say('catalogStatus','Cannot load the catalog. Sign in again or select Products to retry.')}
}
function showPeriod(){
 const category=el('pCategory').value
 say('period',category==='Digital learning'?'Price for 12 months':category==='Software'?'Price per student per year':'Price per item')
}
function editProduct(item){
 editing=item
 say('editorTitle',item?'Edit product':'Add product')
 say('editorStatus','')
 el('pName').value=item?.name||''
 el('pDescription').value=item?.description||''
 el('pPrice').value=item?(item.cents/100).toFixed(2):''
 el('pCategory').value=item?.category||'Study materials'
 el('pCategory').disabled=item?.id===1
 el('pIcon').value=item?.icon||'book'
 el('pPublished').checked=!!item?.published
 el('removeProduct').hidden=!item
 showPeriod()
 el('editor').showModal()
}
async function changeProduct(remove){
 if(saving||el('ownerTab').hidden)return
 const current=editing
 if(remove && (!current || !confirm('Delete “'+current.name+'” from the store? This cannot be undone. Existing course access and purchases are preserved.')))return
 const payload={name:el('pName').value.trim(),description:el('pDescription').value.trim(),cents:Math.round(el('pPrice').valueAsNumber*100),icon:el('pIcon').value,category:el('pCategory').value,published:el('pPublished').checked}
 if(!remove&&(!payload.name||!payload.description||!Number.isSafeInteger(payload.cents)))return say('editorStatus','Complete the name, description and price.')
 const path=current?'?id=eq.'+current.id+'&revision=eq.'+encodeURIComponent(current.revision):''
 if(current&&!remove)payload.revision=crypto.randomUUID()
 saving=true
 for(const id of ['saveProduct','closeEditor','removeProduct'])el(id).disabled=true
 try{
  const res=await fetch(url+productsPath+path,{method:remove?'DELETE':current?'PATCH':'POST',headers:{apikey:key,Authorization:'Bearer '+await bearer(),Prefer:'return=representation','Content-Type':'application/json'},body:remove?undefined:JSON.stringify(payload)})
  if(!res.ok)throw Error()
  const rows=await res.json()
  if(rows.length!==1)return say('editorStatus','Listing changed elsewhere. Cancel and refresh Products before editing.')
  el('editor').close()
  el('findProduct').value=''
  await loadProducts()
 }catch{say('editorStatus','Could not save. Check your owner login and refresh Products before retrying.')}
 finally{
  saving=false
  for(const id of ['saveProduct','closeEditor','removeProduct'])el(id).disabled=false
 }
}
el('editor').oncancel=e=>{if(saving)e.preventDefault()}
el('findProduct').oninput=renderProducts
el('pCategory').onchange=showPeriod
el('addProduct').onclick=()=>editProduct(null)
el('closeEditor').onclick=()=>el('editor').close()
el('removeProduct').onclick=()=>changeProduct(true)
el('productForm').onsubmit=e=>{e.preventDefault();return changeProduct(false)}

async function checkoutOptions(account){
 el('enroll').hidden=true
 const query=new URLSearchParams(window.location.search)
 if(account.suspended || account.access || account.seat){
  if(query.get('payment')==='return'&&account.access)say('paymentStatus','Your course is available.')
  return
 }
 if(query.get('payment')==='return'){
  say('paymentStatus','Checking for verified payment. Please do not pay again.')
  for(let i=0;i<6;i++){
   await new Promise(resolve=>setTimeout(resolve,2500))
   if(!session())return
   const fresh=await api('/rest/v1/rpc/nox_learn','POST',{cmd:{op:'read'}},await bearer())
   if(fresh.id===user.id && (fresh.access||fresh.seat)){
    course(fresh)
    say('paymentStatus',fresh.access?'Your course is available.':'Your seat is reserved.')
    return
   }
  }
  say('paymentStatus','Payment has not been confirmed here. Refresh or contact jamie@nurseonyx.com before trying again.')
  return
 }
 const response=await fetch('/api/store/enroll',{cache:'no-store'})
 if(response.ok && (await response.json()).available===true){
  el('enroll').hidden=false
  say('description','NCLEX-RN® Prep · $49 plus applicable tax for 12 months. No automatic renewal.')
  say('badge','Enrollment open')
  if(query.get('payment')==='cancel')say('paymentStatus','Checkout canceled.')
 }else if(location.hash==='#enroll')say('paymentStatus','Enrollment is temporarily unavailable. Your card has not been charged by this request.')
}
function signInForCheckout(){
 sessionStorage.removeItem(storageKey)
 location.replace('/account?signin=expired#enroll')
}
el('enroll').onclick=async()=>{
 if(el('enroll').disabled)return
 el('enroll').disabled=true
 say('paymentStatus','Opening secure checkout…')
 try{
  let token
  try{token=await bearer()}catch{return signInForCheckout()}
  if(!token)return signInForCheckout()
  const res=await fetch('/api/store/enroll',{method:'POST',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token}})
  const result=await res.json().catch(()=>({}))
  if(res.status===401||result.error==='signin')return signInForCheckout()
  if(res.status===409&&result.existing){
   el('enroll').hidden=true
   const fresh=await api('/rest/v1/rpc/nox_learn','POST',{cmd:{op:'read'}},token)
   if(fresh.id!==user?.id)return signInForCheckout()
   course(fresh)
   say('paymentStatus',fresh.suspended?'This account is paused. Contact support.':fresh.access?'You already have access. Open your course above.':'Your seat is reserved. You do not need to pay again.')
   return
  }
  if(result.error==='closed')return say('paymentStatus','New enrollment is temporarily closed. No payment was taken.')
  if(result.error==='origin')return location.replace('https://www.nurseonyx.com/account#enroll')
  if(result.error==='account')return say('paymentStatus','We could not verify your account. Refresh this page and try again.')
  if(!res.ok||typeof result.url!=='string'||new URL(result.url).origin!=='https://checkout.stripe.com')throw Error()
  location.assign(result.url)
 }catch{
  say('paymentStatus','We couldn’t open Stripe. No payment was taken here. Try again or contact jamie@nurseonyx.com.')
 }finally{el('enroll').disabled=false}
}
