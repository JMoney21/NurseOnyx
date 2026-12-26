(()=>{
const campaigns=[
 ['Welcome to the seven-day challenge','After student opt-in','Start with one question. Before you check the answer, write down the detail that changed your decision. Spend ten minutes today, then mark Day 1 complete.','Start Day 1'],
 ['What changed your answer?','Days 2–7 · daily, with study consent','Yesterday you found the deciding clue. Today, focus on delegation. Compare two choices from your course and explain why you ruled one out.','Open Day 2'],
 ['Your NurseOnyx demo request','After a school submits its request','Thanks for requesting a walkthrough. We received your preferred time and will confirm by email. Is there a specific skill you would like to see?','Review the demo plan'],
 ['Ready to revisit NCLEX Prep?','Once after 24 hours · separate permission required','If you still want to explore NCLEX Prep, you can review what is included and try three free questions. There is no automatic renewal.','View course'],
 ['How did your lab go?','After a confirmed pilot ends','Which parts of the student chart helped your debrief? Reply with one thing to keep and one thing to improve. Please leave out names and patient details.','Share feedback']]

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
 section=which;limit=30
 const isHome=section==='overview',isEmail=section==='emails'
 m('Title').textContent=({overview:'Marketing overview',contacts:'Contacts',emails:'Email campaigns',referrals:'Referrals'})[section]
 document.querySelectorAll('[data-show]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.show===section)))
 m('Graphs').hidden=m('Stats').hidden=!isHome
 m('List').hidden=m('Export').hidden=isEmail
 m('Drafts').hidden=!isEmail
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
  rows=all;m('Export').disabled=false
  m('Notice').textContent=rows.length+' contacts · '+rows.filter(r=>r.follow_up&&r.follow_up<=et.format(new Date())&&!['Opted out','Closed'].includes(r.stage)).length+' follow-ups due · Eastern time'
  stats();list()
 }catch{m('Notice').textContent='Could not load contacts. Reopen Marketing to retry.'}
}
function edit(r){
 selected=r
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
m('Drafts').append(node('p','Preview only. All sending is off. No reminders or automated emails are scheduled.'))
for(const [title,when,body,cta] of campaigns){
 const draft=node('details')
 draft.append(node('summary',title),node('p',when),node('p',body),node('strong',cta+' →'),node('p','Jamie Vaughn, RN · NurseOnyx'))
 m('Drafts').append(draft)
}
document.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>show(b.dataset.show))
m('Close').onclick=()=>m('Dialog').close()
m('Search').oninput=()=>{limit=30;list()}
m('All').onclick=()=>show('contacts')
m('More').onclick=()=>{limit+=30;list()}
m('Period').onchange=stats
window.openMarketing=()=>{if(!el('ownerTab').hidden){show('overview');load()}}
if(!el('marketing').hidden)window.openMarketing()
})()
