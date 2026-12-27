;(()=>{
const root=document.getElementById('mPartners')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const key=id=>root.querySelector('#bp'+id)
const stages=['Prospect','In outreach','Replied','Negotiating','Partner','Paused','Declined','Do not contact','Archived']
const steps=['Invitation','Follow-up','Final note']
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const plus=(day,n)=>new Date(Date.parse(day+'T12:00Z')+86400000*n).toISOString().slice(0,10)
const address=r=>r.email.trim().toLowerCase()
const fresh=()=>({id:crypto.randomUUID(),brand:'',name:'',role:'',email:'',source:'',channel:'',phone:'',angle:'',stage:'Prospect',due:'',notes:'',offer:'',drafts:{},history:[]})
const seed=()=>[
 ['FIGS','a scrub set for the first day of clinicals','General support · request referral','stat@wearfigs.com','www.wearfigs.com'],
 ['Clove','clinical footwear for long shifts','Support · ask about group offers','support@goclove.com','goclove.com/pages/group-orders'],
 ['Uniform Advantage','a first uniform and backup scrubs','Affiliate application','','www.uniformadvantage.com/affiliate-program.html'],
 ['Scrubs & Beyond','a school-approved uniform and accessories','Ask support for the affiliate team','','help.scrubsandbeyond.com/'],
 ['Jaanuu','scrubs for the transition from school to a first nursing job','Support · request referral','support@jaanuu.com','help.jaanuu.com/en-US/contact'],
 ['Eko Health','a digital stethoscope for skills lab','Affiliate application','','www.ekohealth.com/pages/become-an-affiliate'],
 ['Littmann','a first stethoscope for clinical assessment','Contact form','','www.littmann.com/en-us/home/contact/','800-228-3957'],
 ['Nurse Yard','compression socks for clinical rotations','Support · request referral','support@nurseyard.com','nurseyard.com/pages/contact']
].map(([brand,angle,channel,email,url,phone=''])=>({...fresh(),id:brand,brand,angle,channel,email,source:'https://'+url,phone}))
let data=[],blocked=[],revision,current,step=0,dirty=false,busy=false,ticket=0,query='',filter=''
const paused=r=>!stages.slice(0,2).includes(r.stage)
const next=r=>r.history.length
const suppressed=r=>r.stage==='Do not contact'||!!address(r)&&(blocked.includes(address(r))||data.some(x=>x.stage==='Do not contact'&&address(x)===address(r)))
const due=r=>!paused(r)&&!suppressed(r)&&next(r)<3&&r.due&&r.due<=today()
function template(i){
 return [
 ['A NurseOnyx member discount with {{brand}}?',`I’m Jamie Vaughn, RN, founder of NurseOnyx. We help nursing students practice clinical documentation, medication safety and NCLEX prep.

We’re inviting {{brand}} to join our Founding Brand Partners program. Students budgeting for {{angle}} could use a little help.

Would your team consider a member discount code or a trackable link? We’d feature the approved offer and redemption terms in NurseOnyx. If someone else handles partnerships, could you point me their way?`],
 ['A simple pilot for {{brand}} and NurseOnyx',`I’m following up on the NurseOnyx invitation. Could we try a small pilot for members shopping for {{angle}}?

Your team could choose the eligible products, discount and end date. We’d share the approved details with members and check in after the pilot to review redemptions.

Does {{brand}} already have an affiliate or student program we should apply through?`],
 ['Should I close the loop with {{brand}}?',`One last note about our Founding Brand Partners program. We’d love to help NurseOnyx members save on {{angle}} through {{brand}}.

If the timing is right, could you share the best next step? Otherwise I’ll close the loop here. Thanks for your time.`]
 ][i]
}
const expand=t=>t.replace(/{{(name|brand|angle)}}/g,(_,k)=>current[k].trim()||({name:current.brand+' team',brand:'your brand',angle:'clinical essentials'})[k])
function message(){
 const subject=expand(key('Subject').value)
 const body=expand(key('Body').value)
 const sign='Jamie Vaughn, RN\nFounder, NurseOnyx\njamie@nurseonyx.com'
 const footer='NurseOnyx · Partnership invitation\nTo opt out of further outreach, reply “stop.”'
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(subject)}</title></head><body style="margin:0;background:#f4f5f7"><div style="max-width:580px;margin:auto;background:white;color:#172232;font:16px/1.6 Arial,sans-serif"><div style="padding:20px;background:#101319;border-bottom:4px solid #ffca29"><img width="162" src="https://www.nurseonyx.com/gold-brand.webp" alt="NurseOnyx" style="color:white"><div style="color:#ffca29;font-size:12px;letter-spacing:2px;margin-top:12px">FOUNDING BRAND PARTNERS</div></div><div style="padding:22px">${esc(body).replaceAll('\n','<br>')}<p><b>Jamie Vaughn, RN</b><br>Founder, NurseOnyx<br>jamie@nurseonyx.com</p><a style="color:#13223a" href="https://www.nurseonyx.com/">Explore NurseOnyx</a></div><div style="padding:18px;background:#eef1f5;font-size:13px">${esc(footer).replaceAll('\n','<br>')}</div></div></body></html>`
 return {html,body,text:subject+'\n\n'+body+'\n\n'+sign+'\n\n'+footer,subject}
}
const btn=(id,label,cls='')=>`<button type="button" id="bp${id}" class="${cls}">${label}</button>`
const options=(list,v)=>list.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('')
const field=(k,label,type='text')=>`<label>${label}<input name="${k}" type="${type}" maxlength="250" value="${esc(current[k])}" ${k==='brand'?'required':''}></label>`
const ask=()=>!busy&&(!dirty||confirm('Discard unsaved partner edits?'))
function leave(){if(!ask())return false;ticket++;dirty=false;root.replaceChildren();current=null;data=[];return true}
async function open(){
 if(root.childElementCount)return
 const n=++ticket
 root.innerHTML='<p>Loading partner workspace…</p>'
 try{
 const v=await api('/rest/v1/rpc/nox_brand_workspace','POST',{},await bearer())
 if(n!==ticket)return
 revision=v.revision;data=revision?v.records:seed();blocked=v.blocked
 current=structuredClone(data[0]);step=Math.min(2,next(current));dirty=false;query=filter=''
 layout()
 }catch{if(n===ticket){root.innerHTML='Unable to load partner records. '+btn('Retry','Retry');key('Retry').onclick=()=>{root.replaceChildren();open()}}}
}
function layout(){
 root.innerHTML=`<div class="bpBanner"><b>MEMBER DISCOUNTS</b><span>Drafts only · No automatic sends</span></div>
 <div id="bpStats"></div>
 <div class="bpGrid"><div class="card"><div class="row"><strong>Brands</strong>${btn('New','+ Add')}</div>
 <input type="search" id="bpSearch" placeholder="Find a brand or person" aria-label="Search partners" value="${esc(query)}">
 <select id="bpFilter" aria-label="Filter partners">${options(['All active','Due now',...stages],filter)}</select><div id="bpList"></div></div>
 <div><form class="card" id="bpForm"><fieldset id="bpFields"><div class="row"><strong id="bpHeading"></strong>${btn('Save','Save changes','gold')}</div>
 <p role="status" id="bpStatus"></p>
 <div class="bpPair">${field('brand','Brand')}<label>Stage<select name="stage">${options(stages,current.stage)}</select></label>
 ${field('name','Contact name')}${field('role','Role')}${field('email','Email','email')}${field('phone','Phone','tel')}${field('channel','Contact route')}${field('source','Source URL','url')}</div>
 <a id="bpSource" target="_blank" rel="noopener noreferrer">Visit contact page ↗</a>
 <label>Member need · completes “shopping for…”<input name="angle" maxlength="300" value="${esc(current.angle)}"></label>
 <details><summary>Offer, discount code & notes</summary>${field('offer','Proposed terms or code')}<label>Private notes<textarea name="notes" maxlength="5000">${esc(current.notes)}</textarea></label></details>
 <div class="bpPair">${field('due','Next reminder · Eastern','date')}<label>Activity date<input id="bpDate" type="date" max="${today()}" value="${today()}"></label></div>
 <div id="bpHistory"></div>
 <div class="row">${btn('Log','Log external contact')}${btn('Undo','Undo last entry')}</div>
 <p id="bpHint"></p><div class="bpSteps">${steps.map((s,i)=>btn('Step'+i,'Day '+[1,7,14][i]+'<br>'+s)).join('')}</div>
 <label>Subject<input id="bpSubject" required maxlength="180"></label>
 <label>Message<textarea id="bpBody" required rows="9" maxlength="8000"></textarea></label>
 <small>Personalize with {{name}}, {{brand}} and {{angle}}. Review contact routes before outreach.</small>
 <div class="row">${btn('Reset','Restore template')}${btn('Copy','Copy text')}${btn('Download','Export HTML')}</div>
 <p id="bpFeedback" role="status"></p><strong>Draft preview</strong><p id="bpTo"></p>
 <div id="bpPreview"><div><img src="/gold-brand.webp" alt="NurseOnyx">FOUNDING BRAND PARTNERS</div><article id="bpRendered"></article><footer>NurseOnyx · Partnership invitation<br>To opt out of further outreach, reply “stop.”</footer></div>
 <p>Before sending externally, add the approved business address and check opt-outs.</p>
 ${btn('SaveEnd','Save changes','gold')}</fieldset></form></div></div>`
 key('Stats').textContent=data.filter(x=>x.stage!=='Archived').length+' brands  ·  '+data.filter(due).length+' due  ·  '+data.filter(x=>x.stage==='Partner').length+' partners'
 key('Search').oninput=e=>{query=e.target.value;list()}
 key('Filter').onchange=e=>{filter=e.target.value;list()}
 key('New').onclick=()=>choose(fresh())
 key('Form').onsubmit=e=>{e.preventDefault();persist()}
 key('Save').onclick=key('SaveEnd').onclick=persist
 key('Fields').oninput=e=>{
 const k=e.target.name
 if(k)current[k]=e.target.value
 if(e.target.id==='bpDate')return
 if(k==='stage'&&paused(current))current.due=key('Form').elements.due.value=''
 if(!k)current.drafts[step]=[key('Subject').value,key('Body').value]
 changed();paint()
 }
 steps.forEach((_,i)=>key('Step'+i).onclick=()=>{step=i;compose()})
 key('Reset').onclick=()=>{if(confirm('Restore this step’s original wording?')){delete current.drafts[step];changed();compose()}}
 key('Log').onclick=()=>{
 const date=key('Date').value,i=next(current)
 if(!current.brand.trim()||!key('Form').reportValidity())return notice('Check brand details first.')
 if(!date||date>today()||date<(current.history.at(-1)?.date||''))return notice('Check the activity date.')
 if(!confirm('Record that you already made this contact outside NurseOnyx? Nothing will be sent.'))return
 current.history.push({date,step:i,recipient:current.email||current.channel||current.brand,previous:current.due,stage:current.stage})
 current.stage='In outreach';current.due=i<2?plus(date,i?7:6):''
 step=Math.min(i+1,2);changed();layout()
 }
 key('Undo').onclick=()=>{const prev=current.history.pop();if(!prev)return
 if(current.stage==='In outreach'){current.due=prev.previous;current.stage=prev.stage}
 step=prev.step;changed();layout()}
 key('Copy').onclick=async()=>{try{await navigator.clipboard.writeText(message().text);key('Feedback').textContent='Draft copied.'}catch{key('Feedback').textContent='Clipboard unavailable. Use Export HTML.'}}
 key('Download').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([message().html],{type:'text/html'}))
 link.download='NurseOnyx-'+current.brand.replace(/[^a-z0-9]+/gi,'-')+'-'+steps[step]+'.html'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 }
 list();compose();notice(dirty?'Unsaved changes':'')
}
function notice(t){if(!key('Status'))return;key('Status').textContent=t;key('Feedback').textContent=t}
function changed(){dirty=true;notice('Unsaved changes')}
function choose(r){
 if(!ask())return
 current=structuredClone(r);step=Math.min(2,next(r));dirty=false;layout()
 key('Form').scrollIntoView({block:'start'})
}
function list(){
 const box=key('List');box.replaceChildren()
 for(const r of data){
 if(filter==='Due now'?!due(r):filter&&filter!=='All active'?r.stage!==filter:r.stage==='Archived')continue
 if(![r.brand,r.name,r.email,r.role].join(' ').toLowerCase().includes(query.trim().toLowerCase()))continue
 const b=document.createElement('button');b.setAttribute('aria-pressed',String(current.id===r.id))
 b.innerHTML='<strong>'+esc(r.brand)+'</strong><br>'+esc(r.stage)+(due(r)?' · Due':r.due?' · '+esc(r.due):'')
 b.onclick=()=>choose(r);box.append(b)
 }
 if(!box.children.length)box.textContent='No matches'
}
function compose(){
 const [subject,body]=current.drafts[step]||[template(step)[0],'Hi {{name}},\n\n'+template(step)[1]]
 key('Subject').value=subject;key('Body').value=body
 steps.forEach((_,i)=>key('Step'+i).setAttribute('aria-pressed',String(i===step)))
 key('Feedback').textContent='';paint()
}
function paint(){
 const r=current,stop=suppressed(r),off=paused(r)||stop||next(r)>=3
 key('Heading').textContent=r.brand||'New brand'
 key('Source').hidden=!/^https:\/\/[^/]/i.test(r.source)
 if(!key('Source').hidden)key('Source').href=r.source
 key('History').textContent=r.history.map(h=>steps[h.step]+' · '+h.date+' · '+h.recipient).join('\n')
 key('Undo').hidden=!next(r)
 key('Log').disabled=off||step!==next(r)
 key('Form').elements.due.disabled=off
 key('Hint').textContent=stop?'Do not contact · export blocked':paused(r)?'Sequence paused':next(r)>=3?'Sequence complete':'Next · '+steps[next(r)]+' — log only after external outreach. Save to keep changes.'
 key('Copy').disabled=key('Download').disabled=stop||paused(r)
 const msg=message()
 key('To').textContent='To '+(r.email||r.channel||'contact needed')+' · '+msg.subject
 key('Rendered').textContent=msg.body+'\n\nJamie Vaughn, RN\nFounder, NurseOnyx\njamie@nurseonyx.com\n\nExplore NurseOnyx'
}
async function persist(){
 if(busy||!key('Form').reportValidity())return
 const r=structuredClone(current)
 r.brand=r.brand.trim();r.email=address(r)
 if(!r.brand||data.some(x=>x.id!==r.id&&(x.brand.toLowerCase()===r.brand.toLowerCase()||r.email&&address(x)===r.email)))return notice('Enter a unique brand and contact email.')
 if(paused(r)||suppressed(r)||next(r)>=3)r.due=''
 const records=data.filter(x=>x.id!==r.id).concat(r).sort((a,b)=>a.brand.localeCompare(b.brand))
 busy=key('Fields').disabled=true;notice('Saving…')
 try{
 const n=ticket
 const v=await api('/rest/v1/rpc/nox_brand_workspace','POST',{expected:revision,changes:records},await bearer())
 if(n!==ticket)return
 if(v.conflict)return notice('Another session has saved changes. Copy your edits and reopen Brand partners.')
 revision=v.revision;data=v.records;blocked=v.blocked;current=r;dirty=false;layout();notice('Saved · No email sent')
 }catch{notice('Save failed. Your edits are still here. Try again.')}
 finally{busy=false;if(key('Fields'))key('Fields').disabled=false}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
document.getElementById('logout').addEventListener('click',()=>{ticket++;dirty=false;data=[];current=null;root.replaceChildren()})
window.brandDesk={open,leave}
})()
