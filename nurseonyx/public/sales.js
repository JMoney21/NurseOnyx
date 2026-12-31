;(()=>{
const root=el('sales')
if(!root)return
root.innerHTML=`<div class="sh"><div><small>STORE OWNER　 /　 NCLEX PREP</small><h2>Customers &amp; orders</h2></div><button id="reloadSales">↻ Refresh</button></div>
<div id="salesStats"></div><p id="salesGate"></p>
<div class="shopBox">
 <div class="sh"><strong id="checkoutState" role="status">Checking the $49 checkout…</strong>
 <button id="checkStore" type="button">Check checkout</button></div>
 <p role="status" id="checkoutGuidance" hidden></p>
 <details id="checkoutSetup" hidden><summary>Connect live Stripe checkout</summary>
 <ol>
  <li>Use the live NurseOnyx account in <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer">Stripe API keys ↗</a>. Create a restricted key for your own integration with custom permissions.</li>
  <li>Allow Checkout Sessions write and read. Give Prices, Products, Payment Intents and Charges read access. Keep other permissions off.</li>
  <li>In <a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel ↗</a>, open the nurse-onyx project and select Settings → Environment Variables. Store the live key as <code>NCLEX_STRIPE_KEY</code> for Production only. Mark it Sensitive. Never enter a key on this page or in chat.</li>
  <li>Redeploy Production and check again. If the key is already in place, check the active $49 price, published listing, webhook settings and sales switch before creating another key.</li>
 </ol></details>
 <p>This check reads the store status. No order is created or card charged.</p>
</div>
<div class="shopGrid"><div class="shopBox"><div class="sh"><div id="salesModes"><button id="payments">Orders</button><button id="people">Accounts</button></div><select aria-label="Filter" id="salesFilter"></select></div>
<form id="salesSearch"><input id="salesQuery" type="search" maxlength="120" aria-label="Search" placeholder="Name, email or ID"><button class="gold">Search</button></form>
<div id="salesList"></div><div class="sh"><button id="salesPrev">← Back</button><span id="salesPage"></span><button id="salesNext">Next →</button></div></div>
<div class="shopBox" id="saleDetail"></div></div><p id="salesMsg" role="status"></p>`
let mode='orders',page=0,seq=0,busy=false
const node=(tag,text)=>{let e=document.createElement(tag);e.textContent=text;return e}
const date=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const today=()=>new Date().toISOString().slice(0,10)
async function rpc(cmd){
 if(el('salesTab').hidden)throw Error()
 return api('/rest/v1/rpc/nox_owner_orders','POST',{cmd},await bearer())
}
function choose(v){
 if(busy)return
 mode=v;page=0
 for(const [id,k] of [['payments','orders'],['people','accounts']])el(id).setAttribute('aria-pressed',String(mode===k))
 el('salesFilter').replaceChildren(...(v==='orders'?['All orders','Paid','Refunded','Follow up']:['All accounts','Paused']).map(x=>new Option(x,x)))
 el('salesQuery').value=''
 load()
}
function access(r,ready){
 if(r.paused)return 'Paused'
 if(!(r.school>=today()||r.until>=today()||Date.parse(r.paid)>Date.now()))return 'No current access'
 return ready?'Active':'Pending review'
}
async function load(select){
 if(busy)return
 const ticket=++seq,detail=el('saleDetail'),list=el('salesList')
 detail.replaceChildren();list.textContent='Loading…';say('salesMsg','')
 try{
 const data=await rpc({op:'list',view:mode,page,search:el('salesQuery').value.trim(),filter:el('salesFilter').value})
 if(ticket!==seq||!session())return
 const ready=data.bank_ready===true
 el('salesStats').replaceChildren(...[[data.orders,'Orders'],[data.buyers,'Buyers'],[data.holds,'Paused accounts']].map(([x,y])=>{let b=node('div','');b.append(node('small',y),node('strong',String(x)));return b}))
 say('salesGate',ready?'Question bank released. Active seats and purchases can access the course unless paused.':'Release paused. Check for a revision request or a changed question bank. Individual approvals recorded: '+data.approved+'.')
 list.replaceChildren()
 say('salesPage',data.total? (page*25+1)+'–'+Math.min(data.total,(page+1)*25)+' of '+data.total:'0 results')
 el('salesPrev').disabled=page===0;el('salesNext').disabled=(page+1)*25>=data.total
 if(!data.rows.length){
 list.textContent='No matching '+mode+'.'
 detail.append(node('h3',mode==='orders'?'No recorded purchases':'Find a customer'),node('p','Use Accounts to search registered users and manage NCLEX Prep access, even before a purchase.'))
 return
 }
 data.rows.forEach(r=>{
 const b=node('button',''),isOrder=!!r.payment
 const tag=node('span',isOrder?r.refunded?'Refunded':'Paid':access(r,ready))
 tag.className='shopTag'
 b.append(tag,node('b',r.name||r.email),node('span',r.email),node('small',isOrder?date(r.paid_at)+'  ·  '+r.stage+'  ·  …'+r.payment.slice(-8):'Joined '+date(r.created_at)))
 b.onclick=()=>{
 if(busy)return
 list.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
 show(r,ready)
 }
 list.append(b)
 })
 const idx=data.rows.findIndex(r=>(r.payment||r.id)===select)
 list.children[Math.max(0,idx)].click()
 }catch{if(ticket===seq){list.textContent='Unable to load. Refresh or sign back in with your owner account.';detail.replaceChildren()}}
}
function show(r,ready){
 const area=el('saleDetail')
 area.replaceChildren(node('small',r.payment?'ORDER DETAILS':'ACCOUNT DETAILS'),node('h3',r.name||'Customer'),node('div',r.email),node('p','Account ID · '+r.id))
 function line(k,v){const div=node('div','');div.className='sh shopLine';div.append(node('span',k),node('b',v));area.append(div)}
 function action(title,fn){const b=node('button',title);b.className='shopAction';b.onclick=fn;area.append(b);return b}
 async function change(op,message,extra={}){
 if(busy||!confirm(message+'\n\n'+r.email+'\nThis will not charge or refund a payment.'))return
 busy=true;root.inert=true
 try{
 const result=await rpc({op,id:r.id,previous:r.until,wasPaused:r.paused,...extra})
 if(!result.ok)throw Error()
 busy=false;await load(r.payment||r.id);say('salesMsg','Changes saved.')
 }catch{say('salesMsg','Could not confirm the change. Refresh before trying again.');area.prepend(node('p','Save failed or your session changed. Refresh to check the latest status.'))}
 finally{busy=false;root.inert=false}
 }
 if(r.payment){
 line('Product','NCLEX Prep · 12 months');line('Payment',r.refunded?'Fully refunded':'Paid · no full refund');line('Purchase date',date(r.paid_at))
 line('Order expires',date(r.ends_at))
 if(/^pi_[a-zA-Z0-9]+$/.test(r.payment)){
 const a=node('a','View payment or refund in Stripe ↗');a.href='https://dashboard.stripe.com/payments/'+r.payment;a.target='_blank';a.rel='noopener noreferrer';area.append(a)
 }
 area.append(node('p','Stripe shows the exact amount, taxes and partial refunds. Follow-up status is internal.'))
 const stage=node('select',''),notes=node('textarea','')
 stage.setAttribute('aria-label','Order follow-up');notes.setAttribute('aria-label','Internal notes')
 for(const v of ['New','Follow up','Resolved'])stage.add(new Option(v,v))
 stage.value=r.stage;notes.value=r.note;notes.maxLength=500;notes.placeholder='Internal note · no payment details or health information'
 area.append(stage,notes)
 action('Save order update',()=>change('service','Save this internal order update for '+r.payment+'?',{stage:stage.value,note:notes.value,payment:r.payment,version:r.version}))
 }
 area.append(node('h3','NCLEX access'))
 line('Course',access(r,ready))
 line('Paid through',r.paid?date(r.paid):'None')
 line('School through',r.school?date(r.school):'None')
 line('Manual through',r.until?date(r.until):'None')
 const lab=node('label','Manual expiration date (UTC)'),input=node('input','')
 input.type='date';input.min=today();input.required=true;input.value=r.until||'';lab.append(input);area.append(lab)
 action(r.until?'Change expiration':'Grant access',()=>{if(input.reportValidity())change('grant','Set manual access through '+input.value+' UTC? Faculty review and pauses still apply.',{until:input.value})}).className='gold'
 if(r.until)action('Remove manual grant',()=>change('remove','Remove only this manual grant? Paid and school access remain unchanged.'))
 area.append(node('p','Pausing blocks future course loads and progress saves across all sources. Existing open pages may remain visible. Expiration dates keep running.'))
 action(r.paused?'Resume access':'Pause course access',()=>change(r.paused?'resume':'pause',r.paused?'Lift this pause? Original dates and faculty review still apply.':'Pause NCLEX Prep from all sources for this customer?'))
}
el('salesSearch').onsubmit=e=>{e.preventDefault();page=0;load()}
el('salesFilter').onchange=()=>{page=0;load()}
el('payments').onclick=()=>choose('orders')
el('people').onclick=()=>choose('accounts')
async function checkStore(){
 if(el('salesTab').hidden||el('checkStore').disabled)return
 el('checkStore').disabled=true
 el('checkoutGuidance').hidden=true
 say('checkoutGuidance','')
 say('checkoutState','Checking the $49 checkout…')
 try{
  const res=await fetch('/api/store/enroll',{headers:{Authorization:'Bearer '+await bearer()},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Error()
  if(el('salesTab').hidden)return
  const result=await res.json(),open=result.available===true
  if(!open&&typeof result.guidance==='string'){
   say('checkoutGuidance',result.guidance)
   el('checkoutGuidance').hidden=false
  }
  say('checkoutState',open?'$49 checkout enabled · 12 months':'$49 checkout is currently closed')
  el('checkoutSetup').hidden=open
 }catch{say('checkoutState','Unable to verify checkout. Try again.')}
 finally{el('checkStore').disabled=false}
}
el('checkStore').onclick=checkStore
el('reloadSales').onclick=()=>{load();checkStore()}
el('salesPrev').onclick=()=>{if(page>0){page--;load()}}
el('salesNext').onclick=()=>{page++;load()}
window.openSales=()=>{choose(mode);checkStore()}
if(!root.hidden&&!el('salesTab').hidden)window.openSales()
})()
