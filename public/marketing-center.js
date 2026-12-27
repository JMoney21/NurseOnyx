(()=>{
const kind={challenge:'NCLEX challenge',ambassador:'Student ambassador',demo:'Faculty demo',pilot:'School pilot'}
const stages=['New','Requested','Review','Contacted','Demo booked','Pilot','Won','Closed','Opted out']
const path='/rest/v1/nox_marketing'
const fields='id,created_at,kind,name,email,school,source,details,reminders,launch,referred_by,stage,notes,follow_up,revision'
const node=(tag,content='')=>{const n=document.createElement(tag);n.textContent=content;return n}
const m=s=>document.getElementById('m'+s)
const et=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
let rows=[],selected,section='overview',limit=30,run=0
function stats(){
 const school=rows.filter(r=>['pilot','demo'].includes(r.kind))
 const students=rows.filter(r=>r.kind==='challenge')
 const counters=[['Challenge sign-ups',students.length],['School requests',school.length],['Ambassador leads',rows.filter(r=>r.kind==='ambassador').length],['Referred sign-ups',rows.filter(r=>r.referred_by).length]]
 m('Stats').replaceChildren()
 for(const [title,total] of counters){
  const el=node('div');el.className='card';el.append(node('span',title),node('strong',total));m('Stats').append(el)
 }
 const series=[]
 for(let i=6;i>=0;i--){
  const date=new Date(et.format(new Date())+'T12:00:00Z')
  date.setUTCDate(date.getUTCDate()-i-Number(m('Period').value))
  const total=students.filter(r=>et.format(new Date(r.created_at))===et.format(date)).length
  series.push([date.toISOString().slice(5,10),total])
 }
 const peak=Math.max(1,...series.map(x=>x[1]))
 m('Chart').replaceChildren()
 for(const [label,total] of series){
  const el=node('div'),bar=node('i');bar.style.height=(2+total/peak*90)+'px'
  el.append(node('b',total),bar,node('span',label));m('Chart').append(el)
 }
 m('Pipeline').replaceChildren()
 for(const [label,total] of [['Requests',school.length],['Contacted',school.filter(r=>['Contacted','Demo booked','Pilot','Won'].includes(r.stage)).length],['Demo booked',school.filter(r=>r.stage==='Demo booked').length],['Pilots active',school.filter(r=>r.stage==='Pilot').length]]){
  const el=node('div',label),bar=node('progress')
  bar.max=Math.max(1,school.length);bar.value=total;el.append(node('strong',total),bar);m('Pipeline').append(el)
 }
}
function filtered(){
 const query=m('Search').value.toLowerCase().trim()
 return rows.filter(r=>(section!=='referrals'||r.referred_by)&&[r.name,r.school,r.source,kind[r.kind],r.stage,r.email].join(' ').toLowerCase().includes(query))
}
function list(){
 const found=filtered(),n=section==='overview'?5:limit
 m('Rows').replaceChildren()
 for(const r of found.slice(0,n)){
  const button=node('button')
  button.type='button'
  const main=node('div');main.append(node('b',r.name),node('span',r.school||r.email))
  button.append(main,node('span',kind[r.kind]),node('span',r.source),node('b',r.stage))
  if(r.follow_up){const due=node('span','Follow up '+r.follow_up);due.className='due';main.append(due)}
  button.onclick=()=>edit(r)
  m('Rows').append(button)
 }
 if(!found.length)m('Rows').append(node('p','No matching contacts yet.'))
 m('More').hidden=section==='overview'||found.length<=n
}
function show(which){
 section=which;limit=30; if(typeof partnerPanel!=='undefined')partnerPanel.hidden=true
 const isHome=section==='overview',isEmail=section==='emails'
 m('Title').textContent=({overview:'Marketing overview',contacts:'Contacts',emails:'Email campaigns',referrals:'Referrals'})[section]
 document.querySelectorAll('[data-show]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.show===section)))
 m('Graphs').hidden=m('Stats').hidden=!isHome
 m('List').hidden=m('Export').hidden=isEmail
 m('Drafts').hidden=!isEmail; if(isEmail){updateMail();configure()}
 m('Sub').textContent=isHome?'Recent contacts':section==='referrals'?'Referred students':'All contacts'
 m('All').hidden=!isHome;m('Search').hidden=isHome;m('Search').value=''
 list()
}
async function load(){
 const n=++run
 rows=[];stats();list();m('Notice').textContent='Loading contacts…';m('Export').disabled=true
 try{
  const all=[]
  for(;;){
   const page=await api(path+'?select='+fields+'&order=created_at.desc,id.desc&limit=250&offset='+all.length,'GET',undefined,await bearer())
   if(n!==run)return
   if(!Array.isArray(page))throw Error()
   all.push(...page)
   if(page.length<250)break
  }
  rows=all;updateMail();m('Export').disabled=false
  m('Notice').textContent=rows.length+' contacts · '+rows.filter(r=>r.follow_up&&r.follow_up<=et.format(new Date())&&!['Opted out','Closed'].includes(r.stage)).length+' follow-ups due · Eastern time'
  stats();list()
 }catch{m('Notice').textContent='Could not load contacts. Reopen Marketing to retry.'}
}
function edit(r){
 selected=r
 m('Email').disabled=sending||['Closed','Opted out'].includes(r.stage)||rows.some(x=>normalize(x)===normalize(r)&&x.stage==='Opted out')||(r.kind==='challenge'&&!r.launch&&!r.reminders)
 m('Name').textContent=r.name
 m('Detail').textContent=[kind[r.kind],r.email,r.school,r.details,new Date(r.created_at).toLocaleString(),r.stage==='Opted out'?'Do not contact':r.kind==='challenge'?'Study emails requested · '+(r.reminders?'Yes':'No')+' | Launch notice · '+(r.launch?'Yes':'No'):'Request follow-up only'].filter(Boolean).join('\n')
 m('Due').value=r.follow_up||'';m('Notes').value=r.notes;m('Stage').value=r.stage;m('Error').textContent=''
 m('Dialog').showModal()
}
m('Form').onsubmit=async event=>{
 event.preventDefault()
 const r=selected
 m('Save').disabled=true
 try{
  const stage=m('Stage').value
  const res=await fetch(url+path+'?id=eq.'+r.id+'&revision=eq.'+r.revision+'&select=id',{method:'PATCH',
   headers:{apikey:key,Authorization:'Bearer '+await bearer(),Prefer:'return=representation','Content-Type':'application/json'},
   body:JSON.stringify({notes:m('Notes').value,stage,follow_up:stage==='Opted out'?null:m('Due').value||null,revision:crypto.randomUUID()})})
  if(!res.ok||(await res.json()).length!==1)throw Error()
  m('Dialog').close();await load()
 }catch{m('Error').textContent='Could not save. Reopen Marketing and check for changes.'}
 finally{m('Save').disabled=false}
}
m('Export').onclick=()=>{
 const lines=[['Name','Email','Interest','School','Source','Status','Follow-up','Details','Notes','Study emails','Launch notice','Submitted UTC'],...filtered().map(r=>[r.name,r.email,kind[r.kind],r.school,r.source,r.stage,r.follow_up,r.details,r.notes,r.stage!=='Opted out'&&r.reminders,r.stage!=='Opted out'&&r.launch,r.created_at])]
 const csv=lines.map(row=>row.map(t=>'"'+String(t??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=node('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='NurseOnyx-contacts.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
for(const stage of stages)m('Stage').append(node('option',stage))
const purposes={demo:'School demo follow-up',pilot:'Pilot follow-up',ambassador:'Ambassador application',study:'Study reminders',launch:'Enrollment announcement'}
const templates={
 demo:['Your NurseOnyx walkthrough','Hi {{first}},\n\nThanks for requesting a demo. In 15 minutes, I can show your faculty how students scan medications, chart assessments and review a printable grading report.\n\nWhich day and time work best for your team?\n\nhttps://www.nurseonyx.com/schools'],
 pilot:['Your classroom pilot request','Hi {{first}},\n\nThanks for your interest in a two-week NurseOnyx pilot. Which class would you like to include, and what skill would you like to practice?'],
 ambassador:['Your NurseOnyx application','Hi {{first}},\n\nThanks for applying to represent NurseOnyx. What would you like to organize for your classmates?'],
 study:['Your seven-day NCLEX challenge','Hi {{first}},\n\nReady for today’s practice? Try a question, read the rationale and write down the cue that changed your decision.\n\nhttps://www.nurseonyx.com/challenge'],
 launch:['NCLEX Prep enrollment update','Hi {{first}},\n\nYou asked to hear about NCLEX Prep enrollment. You can check availability on our store page.\n\nhttps://www.nurseonyx.com/products']
}
m('Drafts').innerHTML=`<div class="row"><div><small>FROM</small><h3>Jamie Vaughn, RN</h3>jamie@nurseonyx.com</div><button id="mHistory">Recent sends</button></div>
<p id="mSetup" role="status"></p><div hidden id="mLog"></div>
<fieldset id="mControls"><label>Purpose<select id="mPurpose"></select></label>
<div class="row"><b id="mCount">Recipients</b><button id="mSelect">Select up to 25</button></div>
<input type="search" placeholder="Find a contact or school" aria-label="Find a contact or school" id="mFind">
<div id="mAudience"></div>
<div class="row"><b>Message</b><button id="mTemplate">Load template</button><button id="mClear">Clear message</button></div>
<label>Subject<input id="mSubject" maxlength="140"></label><label>Email body<textarea rows="8" id="mBody" maxlength="6000"></textarea></label>
<p>Use {{first}} for a first name. The signature, mailing address and unsubscribe link are added automatically.</p></fieldset>
<div class="row"><button id="mTest">Send test to myself</button><button class="gold" id="mPreview">Preview email →</button></div>
<p id="mResult" role="status"></p>
<dialog id="mProof"><small>FINAL REVIEW</small><h3 id="mPreviewTitle"></h3><p id="mRecipients"></p><select id="mExample" aria-label="Preview recipient"></select><h3 id="mProofSubject"></h3><div id="mExampleBody"></div><p id="mProofNote"></p><div class="row"><button id="mBack">Back to editor</button><button class="gold" id="mSend">Send</button></div></dialog>`
for(const [k,title] of Object.entries(purposes))m('Purpose').add(new Option(title,k))
let ready=false,address='',targets=[],batch='',sending=false,checked=new Set(),configTicket=0
const normalize=r=>r.email.trim().toLowerCase()
function eligible(){
 const purpose=m('Purpose').value,seen=new Set(rows.filter(r=>r.stage==='Opted out').map(normalize))
 return rows.filter(r=>{
 const addr=normalize(r)
 if(seen.has(addr)||r.stage==='Closed')return false
 if(!(r.kind===purpose||(r.kind==='challenge'&&((purpose==='study'&&r.reminders)||(purpose==='launch'&&r.launch)))))return false
 seen.add(addr);return true
 })
}
function updateMail(){
 const all=eligible(),term=m('Find').value.trim().toLowerCase(),visible=all.filter(r=>[r.email,r.name,r.school].join(' ').toLowerCase().includes(term))
 checked=new Set(all.filter(r=>checked.has(r.id)).map(r=>r.id))
 m('Count').textContent=checked.size+' selected · '+all.length+' eligible'
 m('Audience').replaceChildren()
 for(const r of visible.slice(0,100)){
  const label=node('label'),input=node('input');input.type='checkbox';input.checked=checked.has(r.id)
  input.onchange=()=>{
   if(input.checked&&checked.size>=25){input.checked=false;return}
   if(input.checked)checked.add(r.id);else checked.delete(r.id)
   m('Count').textContent=checked.size+' selected · '+all.length+' eligible'
   m('Select').textContent=checked.size?'Clear selection':'Select up to 25'
  }
  const text=node('div');text.append(node('b',r.name),node('span',[r.school,r.email].filter(Boolean).join(' · ')))
  label.append(input,text);m('Audience').append(label)
 }
 if(!visible.length)m('Audience').append(node('p','No eligible contacts match this purpose and search.'))
 if(visible.length>100)m('Audience').append(node('p','Showing 100. Narrow your search to see others.'))
 m('Select').textContent=checked.size?'Clear selection':'Select up to 25'
 m('Select').onclick=()=>{checked=checked.size?new Set():new Set(visible.slice(0,25).map(r=>r.id));updateMail()}
}
async function emailApi(payload){
 const res=await fetch('/api/marketing/email',{method:payload?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+await bearer(),'Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined})
 const data=await res.json()
 if(!res.ok&&!data.status)throw Error()
 return data
}
async function configure(){
 const n=++configTicket
 ready=false;m('Test').disabled=true;m('Mode').textContent='Checking email setup…'
 try{
  const data=await emailApi()
  if(n!==configTicket||sending)return
  ready=data.ready===true;address=data.address
  m('Mode').textContent=ready?'Manual sending enabled':'Preview mode'
  m('Test').disabled=!ready
  m('Setup').textContent=ready?'Each recipient gets a separate email. Verify every address before sending.':'Preview mode · Connect and enable the sender before sending.'
  m('Log').replaceChildren(node('b','Last 40 attempts · Accepted means submitted to the provider.'))
  for(const row of data.items)m('Log').append(node('p',new Date(row.sent_at).toLocaleString()+' · '+row.email+' · '+row.subject+' · '+row.status))
  if(!data.items.length)m('Log').append(node('p','No messages yet.'))
 }catch{if(n===configTicket)m('Mode').textContent=m('Setup').textContent='Mail service unavailable. You can preview messages.'}
}
function template(){const [subject,body]=templates[m('Purpose').value];m('Subject').value=subject;m('Body').value=body}
function resetMail(){checked.clear();m('Find').value='';updateMail()}
m('Purpose').onchange=()=>{resetMail();template()}
m('Template').onclick=()=>{if(confirm('Replace the current message with this template?'))template()}
m('Clear').onclick=()=>{m('Subject').value=m('Body').value=''}
m('History').onclick=()=>{m('Log').hidden=!m('Log').hidden;if(!m('Log').hidden)configure()}
m('Find').oninput=updateMail
m('Email').onclick=()=>{
 const r=selected
 if(!r)return
 m('Purpose').value=r.kind==='challenge'?(r.reminders?'study':'launch'):r.kind
 resetMail();template();checked.add(r.id);updateMail();m('Dialog').close();show('emails')
}
function proof(test){
 const chosen=test?[{name:'Jamie',email:'jamie@nurseonyx.com'}]:eligible().filter(r=>checked.has(r.id))
 const subject=m('Subject').value.trim(),body=m('Body').value.trim()
 if(sending)return
 if(!chosen.length||!body||!subject){m('Result').textContent='Choose a recipient and fill in both message fields.';return}
 const purpose=test?'test':m('Purpose').value
 targets=chosen;batch=crypto.randomUUID()
 m('PreviewTitle').textContent=test?'Test to Jamie only':chosen.length+' individual email'+(chosen.length>1?'s':'')
 m('Recipients').textContent=chosen.map(r=>r.email).join(', ')
 m('Example').replaceChildren(...chosen.map((r,i)=>new Option(r.name,String(i))))
 m('Example').hidden=chosen.length===1
 m('ProofSubject').textContent=subject
 m('Example').onchange=()=>{
 const r=chosen[+m('Example').value]
 m('ExampleBody').textContent=body.replaceAll('{{first}}',()=>r.name.trim().split(/\s+/)[0])+'\n\nJamie Vaughn, RN\nNurseOnyx · jamie@nurseonyx.com\n'+(address||'[Business mailing address]')+'\n\n'+(test?'Test preview · unsubscribe link omitted.':'NurseOnyx marketing email · Unsubscribe: [personal link]')
 }
 m('Example').onchange()
 m('ProofNote').textContent=ready?'Confirm the recipients and message before sending.':'Sending disabled until sender setup is complete.'
 m('Send').textContent=test?'Confirm test':'Send to '+chosen.length;m('Send').disabled=!ready
 m('Send').onclick=async()=>{
  if(sending||!ready||!m('Proof').open)return
  sending=true;m('Send').disabled=true;m('Proof').close()
  m('Controls').disabled=m('Preview').disabled=m('Test').disabled=true
  const results=[]
  try{
   for(const r of targets){
    m('Result').textContent='Submitting '+(results.length+1)+' of '+targets.length+' · Keep this page open.'
    try{
     const result=await emailApi({purpose,id:r.id,revision:r.revision,batch,subject,body,confirmed:true})
     results.push(r.email+' · '+result.status)
     if(result.status==='Accepted')checked.delete(r.id)
     if(['Unknown','Limit reached','Rejected'].includes(result.status))break
    }catch{results.push(r.email+' · Unconfirmed. Check history before retrying.');break}
    if(results.length<targets.length)await new Promise(resolve=>setTimeout(resolve,700))
   }
  }finally{
   if(results.length<targets.length)results.push((targets.length-results.length)+' unsubmitted.')
   m('Result').textContent=results.join('\n')
   m('Controls').disabled=m('Preview').disabled=sending=false;updateMail();configure()
  }
 }
 m('Proof').showModal()
}
m('Back').onclick=()=>m('Proof').close()
m('Test').onclick=()=>proof(true);m('Preview').onclick=()=>proof(false)

/* Founding partners: draft-only workspace, no delivery calls. */
const partnerPanel=node('section'); partnerPanel.hidden=true; partnerPanel.className='card';
m('Drafts').after(partnerPanel);
const partnerNav=node('button','Brand partnerships');partnerNav.type='button';m('Drafts').before(partnerNav);
const seed=[['FIGS','stat@wearfigs.com','Apparel',15],['Clove','group-orders@goclove.com','Footwear',20],['Uniform Advantage','','Uniforms',20],['Scrubs & Beyond','','Retail',20],['JAANUU','support@jaanuu.com','Apparel',20],['Eko Health','','Clinical technology',15],['Littmann','','Clinical equipment',10],['Nurse Yard','support@nurseyard.com','Wellness',20]];
const pp='/rest/v1/nox_partnerships';
const stagesP=['Pending','Contacted','Replied','Negotiating','Secured','Declined','Opted out'];
let partners=[],current=null;
partnerPanel.innerHTML='<h2>Founding Brand Partners 2027</h2><p>Draft only · No automatic sending. Verify contact addresses before outreach.</p><p id="pStatus" role="status"></p><button id="pSeed">Add founding targets</button> <button id="pNew">New contact</button><div id="pList"></div><form id="pForm" hidden><label>Company<input id="pCompany" required maxlength="150"></label><label>Contact email<input id="pEmail" type="email"></label><label>Category<input id="pCategory"></label><label>Target discount (%)<input id="pDiscount" type="number" min="0" max="100"></label><label>Status<select id="pStage"></select></label><label>Last outreach date<input id="pDate" type="date"></label><label>Notes<textarea id="pNotes"></textarea></label><button type="submit">Save contact</button></form><hr><h3>Email campaign composer</h3><label>Sequence<select id="pStep"><option value="0">Day 1 · Invitation</option><option value="1">Day 7 · Follow-up</option><option value="2">Day 14 · Final follow-up</option></select></label><button id="pTemplate">Load personalized draft</button><label>Subject<input id="pSubject"></label><label>Body<textarea id="pBody" rows="12"></textarea></label><button id="pSaveDraft">Save draft</button> <button id="pCopy">Copy email</button> <button id="pHtml">Download branded HTML</button><div id="pPreview" style="margin-top:16px;background:#fff;color:#171717;padding:20px;border-top:5px solid #eab308;white-space:pre-wrap"></div>';
const p=id=>document.getElementById('p'+id);
for(const s of stagesP)p('Stage').add(new Option(s,s));
const pStatus=s=>p('Status').textContent=s;
async function partnerRequest(method='GET',body,query=''){
 const res=await fetch(url+pp+query,{method,headers:{apikey:key,Authorization:'Bearer '+await bearer(),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
 if(!res.ok)throw Error('Partnership storage unavailable. Apply supabase/partnerships.sql and verify owner access.');
 return res.json();
}
function due(r){if(!r.last_outreach||r.stage!=='Contacted')return '';const d=new Date(r.last_outreach+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+(r.step===0?7:14));return r.step>=2?'Sequence complete':'Next review '+d.toISOString().slice(0,10)}
function renderPartners(){p('List').replaceChildren();for(const r of partners){const b=node('button',r.company+' · '+r.stage+' · '+(r.email||'Contact form required')+' '+due(r));b.type='button';b.style.display='block';b.onclick=()=>editPartner(r);p('List').append(b)}}
async function loadPartners(){try{partners=await partnerRequest('GET',undefined,'?select=*&order=company.asc');renderPartners();pStatus(partners.length+' contacts · draft mode')}catch(e){pStatus(e.message)}}
function editPartner(r){current=r;p('Form').hidden=false;for(const [id,k] of [['Company','company'],['Email','email'],['Category','category'],['Discount','discount'],['Stage','stage'],['Date','last_outreach'],['Notes','notes']])p(id).value=r?.[k]??(id==='Stage'?'Pending':'');p('Step').value=String(r?.step??0);p('Subject').value=r?.draft_subject||'';p('Body').value=r?.draft_body||'';previewPartner()}
p('New').onclick=()=>editPartner(null);
p('Seed').onclick=async()=>{try{for(const [company,email,category,discount] of seed){if(!partners.some(r=>r.company===company))await partnerRequest('POST',{company,email,category,discount})}await loadPartners()}catch(e){pStatus(e.message)}};
p('Form').onsubmit=async e=>{e.preventDefault();try{const data={company:p('Company').value.trim(),email:p('Email').value.trim(),category:p('Category').value,discount:Number(p('Discount').value),stage:p('Stage').value,last_outreach:p('Date').value||null,notes:p('Notes').value};const out=await partnerRequest(current?'PATCH':'POST',data,current?'?id=eq.'+current.id:'');editPartner(out[0]);await loadPartners()}catch(e){pStatus(e.message)}};
function previewPartner(){p('Preview').textContent='NURSEONYX | FOUNDING PARTNERS\n\n'+p('Subject').value+'\n\n'+p('Body').value+'\n\n[Business mailing address] · [Unsubscribe link]'}
p('Template').onclick=()=>{const company=p('Company').value||'your company',category=p('Category').value||'healthcare',discount=p('Discount').value||'15',step=Number(p('Step').value);const subjects=[company+' × NurseOnyx | Founding Brand Partnership','Following up | NurseOnyx partnership','Final invitation | NurseOnyx founding partners'];const bodies=['Hello '+company+' Team,\n\nI am Jamie Vaughn, RN, founder of NurseOnyx, a nursing education and clinical simulation platform. We are inviting trusted '+category+' brands to join our founding member benefits program. We would love to explore an exclusive '+discount+'% member discount, affiliate opportunities, featured placement and collaborative promotions. Could you connect me with your partnerships team?','Hello '+company+' Team,\n\nI wanted to follow up on our founding brand partnership invitation. We would welcome a conversation about member discounts and affiliate opportunities. Is someone available for a brief introduction?','Hello '+company+' Team,\n\nI wanted to reach out one final time about our founding partner program. We are flexible on discount structures and promotional opportunities. Thank you for your consideration.'];p('Subject').value=subjects[step];p('Body').value=bodies[step]+'\n\nJamie Vaughn, RN\nFounder | NurseOnyx\nhttps://www.nurseonyx.com';previewPartner()};
p('Subject').oninput=p('Body').oninput=previewPartner;
p('SaveDraft').onclick=async()=>{if(!current){pStatus('Save the contact first.');return}try{const out=await partnerRequest('PATCH',{draft_subject:p('Subject').value,draft_body:p('Body').value,step:Number(p('Step').value)},'?id=eq.'+current.id);current=out[0];await loadPartners();pStatus('Draft saved. No email sent.')}catch(e){pStatus(e.message)}};
p('Copy').onclick=async()=>{try{await navigator.clipboard.writeText(p('Subject').value+'\n\n'+p('Body').value);pStatus('Draft copied.')}catch{pStatus('Copy unavailable; select the draft manually.')}};
p('Html').onclick=()=>{const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');const html='<!doctype html><html><meta charset="utf-8"><body style="background:#f4f4f4;font-family:Arial"><div style="max-width:620px;margin:auto;background:white"><header style="background:#101010;color:#ffd21a;padding:24px;font-size:24px;font-weight:bold">NURSEONYX</header><main style="padding:24px;color:#222"><h2>'+esc(p('Subject').value)+'</h2><div style="white-space:pre-wrap">'+esc(p('Body').value)+'</div></main><footer style="padding:24px;border-top:3px solid #ffd21a">[Business mailing address] · [Unsubscribe link]</footer></div></body></html>';const a=node('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='nurseonyx-partnership-draft.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
partnerNav.onclick=()=>{partnerPanel.hidden=!partnerPanel.hidden;if(!partnerPanel.hidden)loadPartners()};

template()
document.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>show(b.dataset.show))
m('Close').onclick=()=>m('Dialog').close()
m('Search').oninput=()=>{limit=30;list()}
m('All').onclick=()=>show('contacts')
m('More').onclick=()=>{limit+=30;list()}
m('Period').onchange=stats
window.openMarketing=()=>{if(!el('ownerTab').hidden){show('overview');load()}}
if(!el('marketing').hidden)window.openMarketing()
})()
