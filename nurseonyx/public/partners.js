;(()=>{
const root=document.getElementById('mPartners')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const key=id=>root.querySelector('#bp'+id)
let school=false
let steps,stages,endpoint
const brandStages=['Prospect','In outreach','Replied','Negotiating','Partner','Paused','Declined','Do not contact','Archived']
const brandSteps=['Invitation','Follow-up','Final note']
const afterWeek=date=>{let count=0;while(count<5){date=plus(date,1);if(![0,6].includes(new Date(date+'T12:00Z').getUTCDay()))count++}return date}
const campaign=()=>school?'NURSING SCHOOL DEMOS':business(current)?'STUDENT DISCOUNTS':'FOUNDING BRAND PARTNERS'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const plus=(day,n)=>new Date(Date.parse(day+'T12:00Z')+86400000*n).toISOString().slice(0,10)
const business=r=>r.consent==='Verified US business'
const verified=r=>address(r)&&/^https:\/\/[^/\s]+/.test(r.source)&&r.relevance?.trim().length>=10&&r.verifiedOn>=plus(today(),-30)&&r.verifiedOn<=today()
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
const due=r=>!paused(r)&&!suppressed(r)&&next(r)<steps.length&&r.due&&r.due<=today()
function template(i){
 if(school)return [
 ['A simulated EHR for nursing students at {{brand}}',`I’m Jamie Vaughn, RN, founder of NurseOnyx. Where do your students practice managing a nursing shift from the first chart review through handoff?

NurseOnyx is a simulated electronic health record built for nursing education. Students review provider notes, labs and imaging, organize hourly tasks, and document assessments, vital signs, intake and output, wounds and line care. They also work with the electronic MAR, verify medications by barcode, update care plans and give SBAR handoff.

Faculty can assign patients, change vital signs and introduce timed orders while students stay in the chart. Then you can review nursing notes and printable grading reports together.

Could I show your team at {{brand}} both views in 15 minutes? We can focus on {{angle}}. Reply with a time that works or request a walkthrough at https://www.nurseonyx.com/schools#demo`],
 ['Could we try a case your faculty already teach at {{brand}}?',`I’m following up once about a NurseOnyx EHR pilot for {{brand}}.

Imagine a student caring for a simulated patient with heart failure. The instructor changes the oxygen saturation. What does the student notice on the monitor? How do they communicate the change, acknowledge a new order and document the reassessment?

During a debrief, faculty can open the flowsheet, notes and care plan with the student and ask what changed their priorities. We can also use one of your own cases for a two-week classroom pilot.

Would a 15-minute walkthrough help you decide? Reply with a convenient time or visit https://www.nurseonyx.com/schools#demo. If the timing isn’t right, I’ll leave it here.`]
 ][i]
 if(business(current))return [
 ['Student discounts at {{brand}}',`I’m Jamie Vaughn, RN, founder of NurseOnyx. Students preparing for clinicals may need {{angle}}.

Does {{brand}} already offer a nursing student discount? I’d like to point students toward accurate eligibility information. Could you reply with the best public page to share?`],
 ['A question about student eligibility at {{brand}}',`I’m checking back about {{brand}} and the cost of {{angle}}. Is there a student pricing or group purchasing page your team recommends for nursing programs? A link by reply would be helpful.`],
 ['Closing my question about {{brand}} student pricing',`One final note about {{angle}} for nursing students. If {{brand}} has public discount details, I’d welcome a link. Otherwise I’ll leave it here. Thank you for your time.`]
 ][i]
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
const focus=()=>['medication administration and clinical documentation','simulation debriefing and medication safety',''].includes(current.angle.trim())?'a full shift from chart review to handoff':current.angle.trim()
const expand=t=>t.replace(/{{(name|brand|angle)}}/g,(_,k)=>school&&k==='angle'?focus():current[k].trim()||({name:current.brand+' team',brand:'your brand',angle:school?'nursing simulation':'clinical essentials'})[k])
function message(){
 const subject=expand(key('Subject').value)
 const body=expand(key('Body').value)
 const sign='Jamie Vaughn, RN\nFounder, NurseOnyx\njamie@nurseonyx.com'
 const footer='NurseOnyx · '+(school?'Faculty demo invitation':'Partnership invitation')+'\nTo opt out of further outreach, reply “stop.”'
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(subject)}</title></head><body style="margin:0;background:#f4f5f7"><div style="max-width:580px;margin:auto;background:white;color:#172232;font:16px/1.6 Arial,sans-serif"><div style="padding:20px;background:#101319;border-bottom:4px solid #ffca29"><img width="162" src="https://www.nurseonyx.com/gold-brand.webp" alt="NurseOnyx" style="color:white"><div style="color:#ffca29;font-size:12px;letter-spacing:2px;margin-top:12px">${campaign()}</div></div><div style="padding:22px">${esc(body).replaceAll('\n','<br>')}<p><b>Jamie Vaughn, RN</b><br>Founder, NurseOnyx<br>jamie@nurseonyx.com</p><a style="color:#13223a" href="https://www.nurseonyx.com/">Explore NurseOnyx</a></div><div style="padding:18px;background:#eef1f5;font-size:13px">${esc(footer).replaceAll('\n','<br>')}</div></div></body></html>`
 return {html,body,text:subject+'\n\n'+body+'\n\n'+sign+'\n\n'+footer,subject}
}
const btn=(id,label,cls='')=>`<button type="button" id="bp${id}" class="${cls}">${label}</button>`
const options=(list,v)=>list.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('')
const field=(k,label,type='text')=>`<label>${label}<input name="${k}" type="${type}" maxlength="250" value="${esc(current[k])}" ${k==='brand'?'required':''}></label>`
const ask=()=>!busy&&(!dirty||confirm('Discard unsaved edits?'))
function leave(){if(!ask())return false;ticket++;dirty=false;root.replaceChildren();current=null;data=[];return true}
async function open(which='partners'){
 if(root.childElementCount)return
 school=which==='schools'
 stages=school?['Prospect','In outreach','Replied','Demo booked','Pilot','Licensed','Paused','Declined','Do not contact','Archived']:brandStages
 steps=school?['Demo invitation','Follow-up']:brandSteps
 endpoint='/rest/v1/rpc/'+(school?'nox_school_workspace':'nox_brand_workspace')
 const n=++ticket
 root.innerHTML='<p>Loading campaign…</p>'
 try{
 const v=await api(endpoint,'POST',{},await bearer())
 if(n!==ticket)return
 revision=v.revision;data=revision||school?v.records:seed();blocked=v.blocked
 current=structuredClone(data[0]||fresh());step=Math.min(steps.length-1,next(current));dirty=false;query=filter=''
 layout()
 }catch{if(n===ticket){root.innerHTML='Unable to load campaign records. '+btn('Retry','Retry');key('Retry').onclick=()=>{root.replaceChildren();open(which)}}}
}
const reminder=(date,i)=>i===steps.length-1?'':school?afterWeek(date):plus(date,i?7:6)
function layout(){
 root.innerHTML=`<div class="bpBanner"><b>${school?'FACULTY DEMOS':'MEMBER DISCOUNTS'}</b><span>Manual review · No automatic sends</span></div>
 <div id="bpStats"></div>
 <div class="bpGrid"><div class="card"><div class="row"><strong>${school?'Schools':'Brands'}</strong>${btn('New','+ Add')}</div>
 <input type="search" id="bpSearch" placeholder="Search contacts" aria-label="Search contacts" value="${esc(query)}">
 <select id="bpFilter" aria-label="Filter contacts">${options(['All active','Due now','Opted in','Verified US business','Needs review',...stages],filter)}</select><div id="bpList"></div></div>
 <div><form class="card" id="bpForm"><fieldset id="bpFields"><div class="row"><strong id="bpHeading"></strong>${btn('Save','Save changes','gold')}</div>
 <p role="status" id="bpStatus"></p>
 <div class="bpPair">${field('brand',school?'School':'Brand')}<label>Stage<select name="stage">${options(stages,current.stage)}</select></label>
 ${field('name','Contact name')}${field('role','Role')}${field('email','Email','email')}${field('phone','Phone','tel')}${field('channel','Contact route')}${field('source','Source URL','url')}</div>
 <a id="bpSource" target="_blank" rel="noopener noreferrer">Visit contact page ↗</a>
 <label>${school?'Demo focus':'Member need · completes “shopping for…”'}<input name="angle" maxlength="300" value="${esc(school?focus():current.angle)}"></label>
 <details><summary>${school?'Demo, pilot & notes':'Offer, discount code & notes'}</summary>${field('offer',school?'Pilot details':'Proposed terms or code')}${school?field('demo','Demo date','date'):''}<label>Private notes<textarea name="notes" maxlength="5000">${esc(current.notes)}</textarea></label></details>
 <div class="bpPermission">
 ${school?`<details><summary>First contact · phone script</summary>
 <p>Hi, this is Jamie Vaughn. I’m a registered nurse and the founder of NurseOnyx. Could you connect me with whoever oversees simulation or clinical documentation for your nursing program?</p>
 <b>When you reach faculty</b>
 <p>What do your students use to practice charting a full shift before clinicals?</p>
 <p>We built NurseOnyx so students can work through a shift in a simulated EHR, from reviewing their patients’ charts and planning hourly care to documenting assessments, managing medications and giving SBAR handoff. While they work, faculty can change vital signs or introduce new orders and then review how students responded.</p>
 <p>Could I show your team both sides of the chart in 15 minutes? May I email you an invitation and one follow-up? Which address works best?</p>
 <b>If they ask what’s included</b>
 <p>Students can review labs, imaging and provider notes, follow bedside telemetry, chart flowsheets and intake and output, and document wounds, lines and drains on a body map. They can use the MAR with barcode checks, update care plans, write notes and message the care team. Faculty manage cohorts, assign patients, run scenarios and use printable grading reports for debriefing.</p></details>`:''}
 <label>Outreach route<select name="consent">${options(['No opt-in','Opted in','Verified US business'],current.consent)}</select></label>
 <div id="bpOpt">${field('permissionDate','Opt-in date','date')}${field('permissionSource','How did they opt in? Include evidence')}
 <small>Resend requires express opt-in. For a relevant US business address without opt-in, choose Verified US business after checking the official source.</small></div>
 <div id="bpBusiness" hidden><b>Sendcorex · Individual business outreach</b>
 <p>Confirm the address on the organization’s own site or official directory. Enter that page in Source URL above. Exclude personal, purchased, bounced and opted-out contacts.</p>
 ${field('verifiedOn','Address checked on (last 30 days)','date')}${field('relevance','Why is the offer relevant to this person’s work?')}
 <small>Never mark a public listing as consent. Tailor each message. Only ask for a reply, call or page visit. No affiliate recruitment. Stop after any reply. Mark opt-outs, complaints and permanent bounces Do not contact.</small></div>
 <details><summary>Business sender setup</summary><p>Verify nurseonyx.com on the <a href="https://sendcorex.com/pricing" target="_blank" rel="noopener noreferrer">Sendcorex free plan ↗</a> and store SENDCOREX_API_KEY as a production secret in Vercel. Set NOX_B2B_ENABLED to yes and redeploy. Never put credentials in contact fields. Up to 30 outreach attempts per rolling 24 hours.</p></details></div>
 <div class="bpPair">${field('due','Next reminder · Eastern','date')}<label>Activity date<input id="bpDate" type="date" max="${today()}" value="${today()}"></label></div>
 <div id="bpHistory"></div>
 <div class="row">${btn('Log','Log external outreach')}${btn('Undo','Undo last entry')}</div>
 <p id="bpHint"></p><div class="bpSteps">${steps.map((s,i)=>btn('Step'+i,(school?['Start','+5 weekdays'][i]:'Day '+[1,7,14][i])+'<br>'+s)).join('')}</div>
 <label>Subject<input id="bpSubject" required maxlength="140"></label>
 <label>Message<textarea id="bpBody" required rows="9" maxlength="6000"></textarea></label>
 <small>Personalize with {{name}}, {{brand}} and {{angle}}. Review contact routes before outreach.</small>
 <div class="row">${btn('Reset','Restore template')}${btn('Copy','Copy text')}${btn('Download','Export HTML')}</div>
 <p id="bpFeedback" role="status"></p><strong>Draft preview</strong><p id="bpTo"></p>
 <div id="bpPreview"><div><img src="/gold-brand.webp" alt="NurseOnyx">${campaign()}</div><article id="bpRendered"></article><footer>NurseOnyx · ${school?'Faculty demo invitation':'Partnership invitation'}<br>To opt out of further outreach, reply “stop.”</footer></div>
 <p>The sender adds your mailing address and unsubscribe link. Review the full message before sending.</p>
 <p id="bpWhy"></p>${btn('Review','Review & send','gold')} <p id="bpResult" role="status"></p>
 ${btn('SaveEnd','Save changes','gold')}</fieldset></form></div></div>`
 key('Stats').textContent=data.filter(x=>x.stage!=='Archived').length+(school?' schools  ·  ':' brands  ·  ')+data.filter(due).length+' due  ·  '+(school?data.filter(x=>x.stage==='Demo booked').length+' demos booked':data.filter(x=>x.stage==='Partner').length+' partners')
 key('Search').oninput=e=>{query=e.target.value;list()}
 key('Filter').onchange=e=>{filter=e.target.value;list()}
 key('New').onclick=()=>choose(fresh())
 key('Form').onsubmit=e=>{e.preventDefault();persist()}
 key('Save').onclick=key('SaveEnd').onclick=persist
 key('Fields').oninput=e=>{
 const k=e.target.name
 if(k)current[k]=e.target.value
 if(k==='email'||k==='stage'&&current.stage==='Do not contact'){
 current.businessEmail=current.verifiedOn=current.relevance='';current.consent='No opt-in';current.permissionEmail=current.permissionDate=current.permissionSource=''
 const f=key('Form').elements
 if(f.consent){f.consent.value=current.consent;f.permissionDate.value=f.permissionSource.value=f.verifiedOn.value=f.relevance.value=''}
 }
 if(e.target.id==='bpDate')return
 if((k==='brand'||k==='source'||k==='name'||k==='role')&&business(current)){
 current.businessEmail=current.verifiedOn=''
 if(key('Form').elements.verifiedOn)key('Form').elements.verifiedOn.value=''
 }
 if(k==='stage'&&paused(current))current.due=key('Form').elements.due.value=''
 if(!k)current[draftKey()][step]=[key('Subject').value,key('Body').value]
 if(k==='consent'||k==='email'||k==='stage'&&current.stage==='Do not contact')compose()
 changed();paint()
 }
 steps.forEach((_,i)=>key('Step'+i).onclick=()=>{step=i;compose()})
 key('Reset').onclick=()=>{if(confirm('Restore this step’s original wording?')){delete current[draftKey()][step];changed();compose()}}
 key('Log').onclick=()=>{
 const date=key('Date').value,i=next(current)
 if(!current.brand.trim()||!key('Form').reportValidity())return notice('Check contact details first.')
 if(!date||date>today()||date<(current.history.at(-1)?.date||''))return notice('Check the activity date.')
 if(!confirm('Record that you already made this contact outside NurseOnyx? Nothing will be sent.'))return
 current.history.push({date,step:i,recipient:current.email||current.channel||current.brand,previous:current.due,stage:current.stage})
 current.stage='In outreach';current.due=reminder(date,i)
 step=Math.min(i+1,steps.length-1);changed();layout()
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
 key('Review').onclick=review
 list();compose();notice(dirty?'Unsaved changes':'')
}
function notice(t){if(!key('Status'))return;key('Status').textContent=t;key('Feedback').textContent=t}
function changed(){dirty=true;notice('Unsaved changes')}
function choose(r){
 if(!ask())return
 current=structuredClone(r);step=Math.min(steps.length-1,next(r));dirty=false;layout()
 key('Form').scrollIntoView({block:'start'})
}
function list(){
 const box=key('List');box.replaceChildren()
 for(const r of data){
 if(filter==='Opted in'?r.consent!=='Opted in'||paused(r)||suppressed(r):filter==='Verified US business'?!business(r)||paused(r)||suppressed(r):filter==='Needs review'?business(r)||r.consent==='Opted in'||paused(r)||suppressed(r):filter==='Due now'?!due(r):filter&&filter!=='All active'?r.stage!==filter:r.stage==='Archived')continue
 if(![r.brand,r.name,r.email,r.role,r.channel,r.state].join(' ').toLowerCase().includes(query.trim().toLowerCase()))continue
 const b=document.createElement('button');b.setAttribute('aria-pressed',String(current.id===r.id))
 b.innerHTML='<strong>'+esc(r.brand)+(school&&r.state?' · '+esc(r.state):'')+'</strong><br>'+esc(r.stage)+(due(r)?' · Due':r.due?' · '+esc(r.due):'')
 b.onclick=()=>choose(r);box.append(b)
 }
 if(!box.children.length)box.textContent='No matches'
}
const draftKey=()=>business(current)?'businessDrafts':'drafts'
function compose(){
 current[draftKey()]??={}
 const [subject,body]=current[draftKey()][step]||[template(step)[0],'Hi {{name}},\n\n'+template(step)[1]]
 key('Subject').value=subject;key('Body').value=body
 steps.forEach((_,i)=>key('Step'+i).setAttribute('aria-pressed',String(i===step)))
 key('Feedback').textContent='';paint()
}
function paint(){
 const r=current,stop=suppressed(r),off=paused(r)||stop||next(r)>=steps.length
 key('Heading').textContent=r.brand||'New contact'
 key('Source').hidden=!/^https:\/\/[^/]/i.test(r.source)
 if(!key('Source').hidden)key('Source').href=r.source
 key('History').textContent=r.history.map(h=>steps[h.step]+' · '+h.date+' · '+h.recipient+(h.accepted?' · Accepted via '+(h.channel||'Resend'):'')).join('\n')
 key('Undo').hidden=!next(r)||!!r.history.at(-1)?.accepted
 key('Log').disabled=off||step!==next(r)
 key('Form').elements.due.disabled=off
 key('Hint').textContent=stop?'Do not contact · export blocked':paused(r)?'Sequence paused':next(r)>=steps.length?'Sequence complete':'Next · '+steps[next(r)]+' — use the log only for outreach made elsewhere.'
 key('Copy').disabled=key('Download').disabled=stop||paused(r)
 key('Opt').hidden=business(r);key('Business').hidden=!business(r)
 const eligibility=business(r)?(!verified(r)||address(r)!==r.businessEmail?'Check the official source URL, verification date and business relevance, then save.':''):!address(r)||r.consent!=='Opted in'||r.permissionEmail!==address(r)||!r.permissionDate||r.permissionDate>today()||!(r.permissionSource?.trim().length>=4)?'Record opt-in for this address and save to enable sending.':''
 const reason=off?'Sequence inactive, complete or suppressed.':dirty?'Save changes before review.':eligibility?eligibility:step!==next(r)?'Choose the next unfinished step.':step&&(!due(r)||r.history.at(-1).recipient.toLowerCase()!==address(r))?'Follow-up is not due or recipient has changed.':''
 key('Why').textContent=reason||(business(r)?'Review one US business email via Sendcorex.':'Opted-in email via Resend.');key('Review').disabled=!!reason
 const msg=message()
 key('To').textContent='To '+(r.email||r.channel||'contact needed')+' · '+msg.subject
 key('Rendered').textContent=msg.body+'\n\nJamie Vaughn, RN\nFounder, NurseOnyx\njamie@nurseonyx.com\n\nExplore NurseOnyx'
}
async function review(){
 if(busy||dirty||key('Review').disabled)return
 const {subject,body}=message()
 if(business(current)&&/^(re|fw|fwd)\s*:/i.test(subject.trim()))return notice('Use a direct subject without a reply or forwarding prefix.')
 if(!subject.trim()||subject.length>140||!body.trim()||body.length>6000||/\{\{/.test(subject+body))return notice('Check subject, message length and merge fields.')
 const n=ticket,r=current,i=step
 const attempt=crypto.randomUUID()
 busy=key('Fields').disabled=true
 let attempted=false
 try{
 const auth={Authorization:'Bearer '+await bearer()}
 const setup=await fetch('/api/marketing/email',{headers:auth,cache:'no-store'})
 if(!setup.ok)throw Error()
 const config=await setup.json()
 if(n!==ticket)return
 const b2b=business(r)
 if(b2b&&!config.businessReady)return notice('Sendcorex is not enabled. See Business sender setup. Nothing sent.')
 if(!b2b&&!config.ready)return notice('Sending disabled. Check the email setup.')
 const dialog=document.createElement('dialog')
 dialog.className='bpConfirm'
 dialog.innerHTML='<h3>Send one email?</h3><pre></pre><form method="dialog"><button value="cancel">Cancel</button> <button class="gold" value="send">Send now</button></form>'
 dialog.querySelector('pre').textContent=[b2b?'Sendcorex · Confirm relevant US business contact, no reply, objection or bounce, and personalized content.\n'+r.source+'\n'+r.relevance:'Resend · Opted in','From jamie@nurseonyx.com','To '+address(r),subject,'',(b2b?'Commercial solicitation from NurseOnyx · ':'')+body,'','Jamie Vaughn, RN','NurseOnyx · jamie@nurseonyx.com',config.address,'NurseOnyx marketing email · Unsubscribe (unique link)'].join('\n')
 document.body.append(dialog)
 const choice=await new Promise(resolve=>{dialog.onclose=()=>resolve(dialog.returnValue);dialog.showModal()})
 dialog.remove()
 if(choice!=='send'||n!==ticket)return
 attempted=true
 const res=await fetch('/api/marketing/email',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({purpose:school?'school':'partner',id:r.id,revision,step:i,to:address(r),subject,body,batch:attempt,confirmed:true,channel:b2b?'sendcorex':'resend',businessConfirmed:b2b})})
 const result=await res.json()
 if(n!==ticket)return
 if(!res.ok||result.status!=='Accepted')return notice((result.status||'Unconfirmed')+' · Check Email campaigns → recent sends before retrying.')
 const date=today()
 r.history.push({date,step:i,recipient:address(r),accepted:true,channel:b2b?'Sendcorex':'Resend'})
 r.stage='In outreach';r.due=reminder(date,i);step=Math.min(i+1,steps.length-1)
 dirty=true;busy=false;layout()
 await persist()
 if(n===ticket)notice(dirty?'Accepted, but the activity was not saved. Reconcile recent sends before retrying.':'Accepted by '+(b2b?'Sendcorex':'Resend')+' · Activity saved. No other email scheduled.')
 }catch{if(n===ticket)notice(attempted?'Outcome unknown. Check recent sends before retrying.':'Could not open review. No email sent.')}
 finally{busy=false;if(key('Fields'))key('Fields').disabled=false}
}
async function persist(){
 if(busy||!key('Form').reportValidity())return
 const r=structuredClone(current)
 r.brand=r.brand.trim();r.email=address(r)
 if(!r.brand||data.some(x=>x.id!==r.id&&(x.brand.toLowerCase()===r.brand.toLowerCase()||r.email&&address(x)===r.email)))return notice('Enter a unique organization and contact email.')
 if(paused(r)||suppressed(r)||next(r)>=steps.length)r.due=''
 if(r.consent==='Opted in'&&(!r.email||!r.permissionDate||r.permissionDate>today()||!(r.permissionSource?.trim().length>=4)))return notice('Add email, valid permission date and consent evidence.')
 if(business(r)&&!verified(r)&&!paused(r))return notice('Verify the business email, source URL, recent date and relevance first.')
 r.businessEmail=business(r)&&verified(r)?r.email:''
 r.permissionEmail=r.consent==='Opted in'?r.email:''
 const records=data.filter(x=>x.id!==r.id).concat(r).sort((a,b)=>a.brand.localeCompare(b.brand))
 busy=key('Fields').disabled=true;notice('Saving…')
 try{
 const n=ticket
 const v=await api(endpoint,'POST',{expected:revision,changes:records},await bearer())
 if(n!==ticket)return
 if(v.conflict)return notice('Another session has saved changes. Copy your edits and reopen this campaign.')
 revision=v.revision;data=v.records;blocked=v.blocked;current=r;dirty=false;layout();notice('Saved · No email sent')
 }catch{notice('Save failed. Your edits are still here. Try again.')}
 finally{busy=false;if(key('Fields'))key('Fields').disabled=false}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
document.getElementById('logout').addEventListener('click',()=>{ticket++;dirty=false;data=[];current=null;root.replaceChildren()})
window.brandDesk={open,leave}
})()
