import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync(new URL('../public/partners.js',import.meta.url),'utf8')
test('owner partner drafts, merge fields, reminder progression, suppression and persistence',async()=>{
 const nodes={}
 const node=()=>({value:'',children:[],setAttribute(){},replaceChildren(){this.children=[]},append(n){this.children.push(n)},reportValidity:()=>true,scrollIntoView(){},elements:{due:{}}})
 const root=node()
 root.querySelector=id=>nodes[id]??=node()
 const get=id=>root.querySelector('#bp'+id)
 let state={revision:0,records:[],blocked:['stop@example.org']}
 let conflict=false
 const context=vm.createContext({window:{addEventListener(){}},document:{getElementById:id=>id==='mPartners'?root:{addEventListener(){}},createElement:node},crypto,structuredClone,confirm:()=>true,bearer:async()=>'owner',api:async(path,method,body,auth)=>{
 assert.ok(['/rest/v1/rpc/nox_school_workspace','/rest/v1/rpc/nox_brand_workspace'].includes(path))
 assert.equal(auth,'owner')
 if(body.changes){
 if(conflict)return {conflict:true}
 assert.equal(body.expected,state.revision)
 state={...state,revision:state.revision+1,records:structuredClone(body.changes)}
 }
 return structuredClone(state)
 }})
 vm.runInContext(source.replace('window.brandDesk={open,leave}','window.brandDesk={open,leave,message}'),context)
 const desk=context.window.brandDesk
 await desk.open()
 assert.equal(get('List').children.length,8)
 for(const b of get('List').children){
 b.onclick()
 for(let i=0;i<3;i++){
 get('Step'+i).onclick()
 const {html,subject}=desk.message()
 assert.ok(html.includes('FOUNDING BRAND PARTNERS'))
 assert.doesNotMatch(html+subject,/\{\{|undefined/)
 }
 }
 get('New').onclick()
 const edit=(name,value)=>get('Fields').oninput({target:{name,value}})
 edit('brand','Example & Co');edit('email','Stop@example.org')
 assert.ok(get('Download').disabled&&get('Log').disabled)
 edit('email','ok@example.org');edit('name','<script>')
 assert.match(desk.message().html,/&lt;script&gt;/)
 get('Body').value='Dear {{name}}, {{brand}}';edit('','')
 get('Date').value='2025-12-28'
 get('Log').onclick()
 assert.match(root.innerHTML,/2026-01-03/)
 get('Date').value='2026-01-03'
 get('Log').onclick()
 assert.match(root.innerHTML,/2026-01-10/)
 get('Log').onclick()
 assert.match(get('Hint').textContent,/complete/)
 get('Undo').onclick()
 edit('stage','Replied')
 assert.equal(get('Log').disabled,true)
 await get('Save').onclick()
 assert.equal(state.records.length,9)
 const r=state.records.find(x=>x.name==='<script>')
 assert.equal(r.due,'')
 assert.equal(r.history.length,2)
 assert.equal(r.drafts[0][1],'Dear {{name}}, {{brand}}')
 conflict=true
 await get('Save').onclick()
 assert.match(get('Status').textContent,/Another session/)
 desk.leave()
 conflict=false
 state={revision:1,records:[{...r,id:'school1',name:'Dr Smith',stage:'Prospect',brand:'Test College',angle:'medication administration and clinical documentation',email:'school@example.org',history:[],drafts:{}}],blocked:[]}
 await desk.open('schools')
 assert.match(desk.message().body,/Test College/)
 for(const term of ['electronic health record','SBAR','labs','grading reports','a full shift','scan medications','debrief'])assert.ok(desk.message().body.includes(term),term)
 assert.match(root.innerHTML,/phone script[\s\S]*bedside telemetry/)
 assert.ok(get('Review').disabled)
 edit('consent','Opted in')
 edit('permissionDate','2026-01-01')
 edit('permissionSource','Requested this sequence by phone')
 await get('Save').onclick()
 assert.equal(get('Review').disabled,false)
 get('Date').value='2026-01-09'
 get('Log').onclick()
 assert.match(root.innerHTML,/2026-01-16/)
 assert.match(desk.message().body,/two-week pilot/)
 assert.ok(desk.message().body.includes('$50 per student per year'))
 assert.ok(!desk.message().body.includes('{{'))
 assert.ok(get('Review').disabled)
 edit('email','another@example.org')
 await get('Save').onclick()
 assert.ok(get('Review').disabled)
 edit('consent','Verified US business')
 edit('source','https://example.org/staff')
 edit('relevance','Nursing program director')
 edit('verifiedOn',new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date()))
 await get('Save').onclick()
 assert.equal(state.records[0].permissionEmail,'')
 assert.equal(state.records[0].businessEmail,'another@example.org')
 assert.ok(get('Review').disabled) // previous step belongs to a different address
 edit('email','third@example.org')
 assert.ok(get('Review').disabled)
 assert.doesNotMatch(source,/resend\.com|setInterval/)
})
