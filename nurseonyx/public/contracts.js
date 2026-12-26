;(()=>{
const root=el('contracts')
if(!root)return
let loading=false
async function authorize(){
 const r=await fetch('/api/contracts',{cache:'no-store',headers:{Authorization:'Bearer '+await bearer()}})
 if(!r.ok)throw Error('Owner verification failed. Sign in again.')
 const result=await r.json()
 if(result.id!==user.id)throw Error('Account changed. Please reload.')
 return result
}
window.contractDesk=async()=>{
 if(loading||root.querySelector('form')||el('contractTab').hidden)return
 loading=true;root.textContent='Checking owner access…'
 try{build((await authorize()).agreements)}catch(e){root.textContent=e.message}
 finally{loading=false}
}
function build(agreements){
 root.innerHTML=`
 <div class="ctHead"><div><small>OWNER WORKSPACE</small><h2>School contracts</h2></div><button id="ctReset">＋ New contract</button></div>
 <div class="ctGrid"><form id="ctForm" autocomplete="off">
 <div class="ctType"><button type="button" id="ctAnnual">Annual license</button><button type="button" id="ctPilot">14-day pilot</button></div>
 <div id="ctFields"></div>
 <div class="ctSig"><small>PROVIDER SIGNATURE</small>
 <label>Signature style<select id="ctMode"><option>Typed name</option><option>Draw by hand</option></select></label>
 <div id="ctHand" hidden><canvas width="800" height="200" aria-label="Draw your signature"></canvas><button type="button" id="ctClear">Clear drawing</button><p>Drawing stays in this tab until cleared or reloaded.</p></div>
 <p id="ctTyped"></p>
 <label><input type="checkbox" id="ctRemember"> Remember provider details on this device</label>
 <p>For private devices only. Uncheck to remove saved details. School information is not saved.</p></div>
 <button class="gold" id="ctReview">Review agreement →</button>
 </form>
 <div class="ctRight"><div class="ctTools"><small id="ctState">UNSIGNED DRAFT</small><button id="ctPrint">Print / Save PDF</button></div>
 <div id="ctPaper" tabindex="0" aria-label="Agreement preview"></div>
 <div id="ctApprove" hidden><label><input type="checkbox" id="ctIntent"> I have reviewed this agreement and authorize my electronic signature as the provider.</label>
 <button id="ctSign" class="gold">Apply my signature</button></div>
 <div id="ctInfo" role="status"></div></div></div>`
 const form=el('ctForm'),paper=el('ctPaper'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
 const key='nox-provider-'+user.id
 const providers=['business','address','provider','role']
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 el('ctRemember').checked=!!saved.business
 const fields={},groups={}
 function add(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 function group(name,items){
  const box=groups[name]=add(el('ctFields'),'fieldset','')
  add(box,'legend',name)
  for(const [id,title,type='text',value='',limit=84] of items){
   const lab=add(box,'label',title),i=fields[id]=add(lab,'input','')
   i.type=type;i.name=id;i.required=true;i.maxLength=limit
   i.value=providers.includes(id)?saved[id]||value:value
   if(type==='number'){i.min=id==='fee'?'.01':'1';i.max=id==='fee'?'99999999':'99999';i.step=id==='fee'?'.01':'1'}
   if(type==='date'){i.min='2020-01-01';i.max='2099-12-31'}
  }
 }
 group('01   School details',[['school','Legal school name'],['location','School address','text','',140],['program','Program, campus or class'],['lead','Faculty lead'],['email','Faculty email','email'],['security','School notices / security email','email']])
 group('02   Access',[['start','Start date','date'],['seats','Student limit','number']])
 group('Annual billing',[['fee','Annual fee (USD)','number'],['billing','Billing contact'],['invoice','Billing email','email'],['po','PO number or exemption']])
 group('Free pilot',[['skill','Skill to evaluate'],['meeting','Debrief date, time and time zone']])
 group('03   Signers',[['rep','School representative'],['title','School representative title'],['riders','Attached riders or none','text','None']])
 group('04   NurseOnyx',[['business','Provider legal name'],['address','Provider address','text','',140],['provider','Your full name'],['role','Your title']])
 const val=id=>fields[id].value.trim()
 let pilot=false,signed='',version=0,ink=false,last=null
 const hand=()=>el('ctMode').selectedIndex===1
 const display=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
 function render(){
  const blank='____________________',v=id=>val(id)||blank
  const start=new Date(val('start')+'T12:00:00'),end=new Date(start)
  if(pilot)end.setDate(end.getDate()+13)
  else{end.setFullYear(end.getFullYear()+1);end.setDate(end.getDate()-1)}
  const dates=isNaN(+start)?'Select a start date':display(start)+' – '+display(end)
  const rows=[['Provider',v('business')+'  ·  NurseOnyx'],['Provider address',v('address')],['School',v('school')],['School address',v('location')],['Program / class',v('program')],['Faculty lead',v('lead')+'  ·  '+v('email')],['Active students',v('seats')+'  ·  Faculty included'],['Access dates',dates]]
  if(pilot)rows.push(['Pilot fee','$0  ·  No automatic conversion'],['Skill',v('skill')],['Debrief',v('meeting')])
  else rows.push(['Annual fee',val('fee')?money(Math.round(Number(val('fee'))*100)):blank],['Billing',v('billing')+'  ·  '+v('invoice')],['Purchase order',v('po')])
  function list(page,entries){
   const dl=add(page,'dl','')
   for(const [k,x] of entries){add(dl,'dt',k);add(dl,'dd',x)}
  }
  paper.replaceChildren()
  const pages=pilot?agreements.pilot:agreements.annual
  el('ctState').textContent=(signed?'PROVIDER SIGNED':'UNSIGNED DRAFT')+'  /  '+pages.length+' PAGES'
  el('ctTyped').textContent=val('provider')||'Enter your name above'
  el('ctTyped').hidden=hand();el('ctHand').hidden=!hand()
  pages.forEach((blocks,i)=>{
   const page=add(paper,'article',''),top=add(page,'div','')
   top.className='ctBrand';const logo=add(top,'img','');logo.src='/gold-brand.webp';logo.alt='NurseOnyx'
   add(top,'span',(signed?'NURSEONYX':'DRAFT')+'   /   '+(i+1)+' OF '+pages.length)
   for(const [j,[tag,text]] of blocks.entries()){
    add(page,tag,text)
    if(!i&&j===1)list(page,rows)
   }
   if(i===pages.length-1){
    list(page,[['School notices',v('security')],['Provider notices','jamie@nurseonyx.com'],['Riders',v('riders')]])
    add(page,'h3','School representative  /  '+v('rep')+', '+v('title'))
    add(page,'p','Signature ________________________________    Date ______________')
    add(page,'h3','Provider  /  '+v('provider')+', '+v('role'))
    const line=add(page,'div','');line.className='ctLine'
    if(signed&&hand()){const c=canvas.cloneNode();c.getContext('2d').drawImage(canvas,0,0);line.append(c)}
    else add(line,'em',signed?'/s/ '+val('provider'):'Signature _______________________')
    add(line,'span',signed?'Signed '+signed:'Date ______________')
   }
  })
 }
 function edit(){
  version++;signed='';el('ctApprove').hidden=true;el('ctIntent').checked=false
  el('ctInfo').textContent='';render()
 }
 function choose(isPilot){
  pilot=isPilot
  for(const [name,off] of [['Annual billing',pilot],['Free pilot',!pilot]])groups[name].hidden=groups[name].disabled=off
  el('ctAnnual').setAttribute('aria-pressed',String(!pilot));el('ctPilot').setAttribute('aria-pressed',String(pilot));edit();paper.scrollTop=0
 }
 el('ctAnnual').onclick=()=>choose(false);el('ctPilot').onclick=()=>choose(true)
 function clear(){ctx.clearRect(0,0,800,200);ink=false;edit()}
 el('ctClear').onclick=clear
 function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*200/r.height]}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=point(e);edit()}
 canvas.onpointermove=e=>{
  if(!last||!canvas.hasPointerCapture(e.pointerId))return
  ctx.strokeStyle='#173966';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...last);last=point(e);ctx.lineTo(...last);ctx.stroke();ink=true
 }
 canvas.onlostpointercapture=()=>{last=null}
 form.oninput=e=>{e.target.setCustomValidity?.('');edit()}
 el('ctRemember').onchange=()=>{if(!el('ctRemember').checked)try{localStorage.removeItem(key)}catch{say('ctInfo','Device storage unavailable.')}}
 el('ctReset').onclick=()=>{
  if(!confirm('Clear this school and start another agreement? Save your PDF first.'))return
  for(const [id,n] of Object.entries(fields))if(!providers.includes(id)){n.value=id==='riders'?'None':'';n.setCustomValidity('')}
  choose(false);fields.school.focus()
 }
 form.onsubmit=e=>{
  e.preventDefault()
  for(const n of Object.values(fields))if(!n.matches(':disabled')&&!n.value.trim()){n.setCustomValidity('Enter a value.');n.reportValidity();return}
  if(hand()&&!ink){canvas.scrollIntoView({block:'center'});say('ctInfo','Draw your signature or select Typed name.');return}
  edit()
  if(el('ctRemember').checked)try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(providers.map(k=>[k,val(k)]))))}catch{say('ctInfo','Provider details could not be saved on this device.')}
  paper.scrollTop=0;paper.focus();el('ctApprove').hidden=false
  paper.parentElement.scrollIntoView({block:'start'})
 }
 el('ctSign').onclick=async()=>{
  if(!el('ctIntent').checked){say('ctInfo','Check the authorization box first.');return}
  const current=version
  try{
   const check=await authorize()
   if(current!==version||!el('ctIntent').checked||root.hidden||!session())return
   if(JSON.stringify(check.agreements)!==JSON.stringify(agreements))throw Error('Terms changed. Reload and review again.')
   signed=display(new Date());render();el('ctApprove').hidden=true;paper.scrollTop=paper.scrollHeight
   say('ctInfo','Provider signature applied. Print or save your PDF before leaving. Editing clears the signature.')
  }catch(e){say('ctInfo',e.message)}
 }
 el('ctPrint').onclick=()=>{const title=document.title;document.title='NurseOnyx '+(pilot?'Pilot':'License')+' '+val('school')+(signed?'':' Draft');window.print();document.title=title}
 choose(false)
 
}
if(!root.hidden&&!el("contractTab").hidden)window.contractDesk()
})()
