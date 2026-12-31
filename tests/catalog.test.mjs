import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {GET} from '../app/account/route.js'
import {randomUUID} from 'node:crypto'
process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.test'
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='fake'
test('owner edits, conflict checks, delete confirmation and blocked customer',async()=>{
 const html=await GET().text()
 const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{value:'',close(){},showModal(){},replaceChildren(){},append(){}}]))
 nodes.config.textContent=html.match(/id="config">([^<]+)/)[1]
 let writes=[],confirmed=false
 const ctx={location:{hash:'#enroll'},crypto:{randomUUID},confirm:()=>confirmed,document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},window:{addEventListener(){}},sessionStorage:{getItem:()=>null},fetch:async(url,opts)=>{
  if(opts.method==='GET')return Response.json([])
  writes.push([url,opts.method,opts.body&&JSON.parse(opts.body)])
  return Response.json([{id:21}])
 }}
 vm.createContext(ctx)
 vm.runInContext(fs.readFileSync('public/customer.js','utf8'),ctx)
 assert.match(nodes.accountHint.textContent,/existing school access/)
 ctx.sessionStorage.getItem=()=>'{"access_token":"demo"}'
 ctx.editProduct(null)
 nodes.pName.value='Course'
 nodes.pDescription.value='Practice'
 nodes.pPrice.valueAsNumber=49
 nodes.ownerTab.hidden=true
 await ctx.changeProduct(false)
 assert.equal(writes.length,0)
 nodes.ownerTab.hidden=false
 await ctx.changeProduct(false)
 assert.equal(writes[0][1],'POST')
 assert.equal(writes[0][2].cents,4900)
 const item={...writes[0][2],id:21,revision:'v1'}
 ctx.editProduct(item)
 await ctx.changeProduct(false)
 assert.equal(writes[1][1],'PATCH')
 assert.match(writes[1][0],/id=eq.21&revision=eq.v1/)
 ctx.editProduct(item)
 await ctx.changeProduct(true)
 assert.equal(writes.length,2)
 confirmed=true
 await ctx.changeProduct(true)
 assert.equal(writes[2][1],'DELETE')
})
