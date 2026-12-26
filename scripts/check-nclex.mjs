import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
// Run with node scripts/check-nclex.mjs /private/path/to/uncompressed-course.js
// Never commit the licensed content or store it in a public directory.
import {createHash} from 'node:crypto'
const src=readFileSync(process.argv[2],'utf8')
const digest=readFileSync(new URL('../app/learn/assets.js',import.meta.url),'utf8').match(/export const digest="([a-f0-9]+)"/)[1]
assert.equal(createHash('sha256').update(src).digest('hex'),digest)
const nodes={}
const byId=id=>nodes[id]??={}
const ctx={document:{getElementById:byId,querySelector:()=>({scrollIntoView(){}})},window:{scrollTo(){}},localStorage:{getItem:()=>null,setItem(){}},confirm:()=>true,alert:m=>{throw Error(m)}}
runInNewContext(src+';globalThis.audit={Q,pool,question,state,faculty,submitItem,pick,description,spaced}',ctx)
const {Q,pool,question,state,faculty,submitItem,pick,description,spaced}=ctx.audit
assert.equal(pool.length,2000)
assert.equal(Q.length,2006)
const categories=Array(8).fill(0)
const stems=new Set()
for(const [pos,i] of pool.entries()){
 const q=Q[i]
 assert.equal(q.no,pos+1)
 assert.ok(!stems.has(q.stem),q.stem)
 stems.add(q.stem)
 categories[q.m]++
 assert.ok(q.why.length>15&&q.opts.length>=4&&q.opts.length<=5&&new Set(q.opts).size===q.opts.length)
 assert.ok(q.key.length>0&&q.key.length<q.opts.length&&[...new Set(q.key)].sort().join('')===q.key)
 for(const j of q.key)assert.ok(q.opts[j])
 if(/foley|urinary catheter|catheter bag|urinary drainage/i.test(q.stem))assert.doesNotMatch(JSON.stringify(q),/oxygen|fire safety|ignition|cigarette/i)
 state.run={list:[i],title:'QA',pos:0,attempt:[],picked:[]}
 question(false)
 for(const j of [...q.key].reverse())pick(+j)
 submitItem()
 assert.equal(state.answers[i],q.key)
 assert.ok(nodes.root.innerHTML.includes('Correct ✓')&&nodes.root.innerHTML.includes(description(q,q.key))&&nodes.root.innerHTML.includes(q.why))
}
const ranges=[[15,21],[10,16],[6,12],[6,12],[6,12],[13,19],[9,15],[11,17]]
categories.forEach((n,i)=>assert.ok(n/20>=ranges[i][0]&&n/20<=ranges[i][1]))
faculty(450)
assert.ok(nodes.root.innerHTML.includes('pulled out a Foley'))
const set=spaced(pool,150)
assert.equal(new Set(set.map(i=>Q[i].cluster||i)).size,150)
console.log(categories, 'All 2,000 keys, explanations, case isolation and faculty view passed.')
