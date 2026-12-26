import {scenarios} from './cases.mjs'
const css=`
.ng{color:#162740}.ng h1{font-size:clamp(26px,3vw,37px);margin:4px 0 10px;line-height:1.15}
.ngHead,.ngFoot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}
.ng small,.ngTag{font-size:11px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;color:#54647a}
.ngGrid{display:grid;grid-template-columns:1fr 1.25fr;gap:22px;align-items:start}
.ngCards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:16px 0 26px}
.ngSheet,.ngCard{border:1px solid #d8dfe7;border-radius:16px;background:#fff;min-width:0;overflow:hidden}
.ngCard{padding:21px;display:flex;flex-direction:column;gap:9px;align-items:start}
.ngCard h2{font-size:20px;line-height:1.25;margin:0}.ngCard p{margin:0 0 auto;font-size:14px}
.ngChart{background:#10243d;color:#fff;padding:20px 22px;border-bottom:4px solid #ffce32}
.ngChart small{color:#ffda61}.ngChart h2{margin:6px 0 0;color:inherit;font-size:20px}
.ngRow{padding:14px 22px;border-bottom:1px solid #e3e9ed;font-size:15px}
.ngRow b{display:block;color:#156664;font-size:13px;margin-bottom:4px}
.ngNew{background:#edf8f6}.ngNew b:after{content:"  ·  NEW";font-size:10px}
.ngTask{padding:23px}.ngTask h2{font-size:21px;line-height:1.33;margin:12px 0 6px}.ngTask p{margin:5px 0 13px}
.ngPick{display:flex;align-items:center;gap:10px;width:100%;background:white;border:1px solid #ced7e0;padding:12px 14px;border-radius:9px;margin:9px 0;text-align:left;font-weight:500;font-size:15px}
.ngPick:before{content:"";box-sizing:border-box;flex:none;border:1px solid #8091a5;width:18px;height:18px;border-radius:5px;text-align:center;line-height:17px}
.ngPick[aria-pressed=true]{background:#e8f6f4;border-color:#158379;color:#074f4c}
.ngPick[aria-pressed=true]:before{content:"✓";background:#126c67;color:white;border-color:#126c67}
.ngMark[aria-pressed=true]{background:#fff2bd;border-color:#c39814;color:#453000}
.ngMark[aria-pressed=true]:before{background:#765100;border-color:#765100}
.ngFoot{margin:20px 0 0;border-top:1px solid #e2e7ee;padding-top:16px}
.ng button.primary{background:#ffcd33;color:#102039;padding:11px 16px;border-radius:10px}
.ng table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:14px}
.ng th,.ng td{border:1px solid #d8e0ea;overflow-wrap:anywhere;padding:9px}
.ng th{background:#eef2f6}.ng th:first-child{width:43%;text-align:left}
.ng td{text-align:center;padding:0}.ng td label{display:grid;place-items:center;cursor:pointer;min-height:48px;margin:0}.ng td input{width:20px;height:20px;margin:0;accent-color:#106b65}
.ng select{max-width:100%;width:100%;display:block;white-space:normal;height:auto;padding:10px 5px;margin:6px 0 14px;font-size:15px}
.ngBow{display:grid;grid-template-columns:1fr .95fr 1fr;gap:14px;align-items:center}
.ngBow section{padding:12px;background:#f2f6f8;border-radius:12px}.ngBow section:nth-child(2){background:#fff1bc}
.ngSteps{display:flex;gap:5px;margin:10px 0 18px}.ngSteps i{height:5px;background:#dfe6ed;flex:1;border-radius:4px}.ngSteps .ngOn{background:#0e756e}
.ng details{background:white;margin:12px 0;padding:16px;border:1px solid #dae2ea;border-radius:12px}
.ng summary{font-weight:700;cursor:pointer}.ng .ngCorrect{color:#08665c}.ng p{overflow-wrap:anywhere}
@media(max-width:840px){.ngGrid,.ngCards,.ngBow{grid-template-columns:1fr}.ngTask,.ngCard{padding:15px}.ngRow{padding:12px 16px}.ng th{font-size:12px;padding:6px}.ngBow section:nth-child(2){order:-1}}
`
const runtime=String.raw`
function ngStore(){return state.nextGenV1 ||= {}}
function ngRun(id){return ngStore()[id] ||= {answers:[],draft:[]}}
function ngGroups(q){
 if(q.rows)return q.rows.map(([name,n])=>[name,q.cols.map((x,j)=>(n===j?'*':'')+x),1])
 return q.groups||[['',q.options,q.type==='Single choice'?1:q.type==='Highlight'?3:0]]
}
function ngKeys(opts){return opts.flatMap((x,i)=>x.startsWith('*')?[i]:[])}
function ngClean(x){return esc(x.replace(/^\*/,''))}
function ngScore(q,a){
 let earned=0,total=0
 ngGroups(q).forEach(([,opts,cap],j)=>{
  const key=ngKeys(opts),picked=a[j]||[]
  total+=key.length
  earned+=Math.max(0,picked.reduce((s,i)=>s+(key.includes(i)?1:cap?0:-1),0))
 })
 return [earned,total]
}
function ngComplete(q,a){return ngGroups(q).every(([,opts,cap],i)=>cap?a[i]?.length===cap:a[i]?.length>0)}
function ngResult(id){
 const run=ngRun(id),c=ngCases[id]
 return c.questions.reduce(([e,m],q,j)=>{let [p,t]=ngScore(q,run.answers[j]||[]);return [e+p,m+t]},[0,0])
}
function ngLibrary(){
 function card(c,id){
  const n=ngRun(id).answers.length,t=c.questions.length,done=n===t
  return '<section class="ngCard"><small>'+c.unit+'</small><h2>'+c.title+'</h2><p>'+c.patient+'</p><b>'+(done?ngResult(id).join(' / ')+' points':n+' / '+t+' completed')+'</b>'+button(done?'Review results':n?'Resume →':'Start →','ngOpen('+id+')',done?'secondary':'primary')+'</section>'
 }
 render('<div class="ng">'+back()+'<div class="ngTag">NurseOnyx · Owner preview</div><h1>Next Gen clinical judgment</h1><p>Work through the chart one decision at a time. Submitted answers lock. Review your reasoning at the end.</p><h2>Unfolding cases</h2><div class="ngCards">'+ngCases.map((c,i)=>c.questions.length>1?card(c,i):'').join('')+'</div><h2>Stand-alone items</h2><div class="ngCards">'+ngCases.map((c,i)=>c.questions.length===1?card(c,i):'').join('')+'</div>'+button('Original case · Breakfast delayed','ngOriginal()','secondary')+'<details><summary>Practice scoring</summary><p>Each correct response, row or blank earns one point. In unrestricted multiple response, each incorrect selection subtracts one point down to zero for the item. Fixed-count questions award credit for correct selections. These points are separate from practice accuracy and official NCLEX scoring.</p></details></div>',2)
}
function ngChart(c,k){
 return '<aside class="ngSheet"><div class="ngChart"><small>Simulated chart · '+c.unit+'</small><h2>'+c.patient+'</h2></div>'+c.chart.filter(r=>r[0]<=k).map(([step,t,label,text])=>'<div class="ngRow '+(step===k&&k?'ngNew':'')+'"><b>'+t+'　'+label+'</b>'+esc(text)+'</div>').join('')+'</aside>'
}
function ngOptions(id,q,a){
 const groups=ngGroups(q)
 if(q.rows)return '<table><thead><tr><th>Finding</th>'+q.cols.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+groups.map(([row,cols],i)=>'<tr><th scope="row">'+esc(row)+'</th>'+cols.map((x,j)=>'<td><label><input type="radio" name="ng'+i+'" aria-label="'+esc(row)+' — '+ngClean(x)+'" '+(a[i]?.includes(j)?'checked':'')+' onchange="ngPick('+id+','+i+','+j+')"></label></td>').join('')+'</tr>').join('')+'</tbody></table>'
 return '<div class="'+(q.type==='Bow-tie'?'ngBow':'')+'">'+groups.map(([label,opts,cap],i)=>{
  if(q.type==='Drop-down')return '<label>'+esc(label)+'<select onchange="ngPick('+id+','+i+',+this.value)"><option value="-1">Select an answer</option>'+opts.map((x,j)=>'<option value="'+j+'" '+(a[i]?.includes(j)?'selected':'')+'>'+ngClean(x)+'</option>').join('')+'</select></label>'
  return '<section>'+(label?'<b>'+esc(label)+' · '+cap+'</b>':'')+opts.map((x,j)=>'<button type="button" class="ngPick '+(q.type==='Highlight'?'ngMark':'')+'" aria-pressed="'+!!a[i]?.includes(j)+'" onclick="ngPick('+id+','+i+','+j+')">'+ngClean(x)+'</button>').join('')+'</section>'
 }).join('')+'</div>'
}
function ngOpen(id){
 const c=ngCases[id],r=ngRun(id),k=r.answers.length,q=c.questions[k],n=c.questions.length
 if(!q)return ngReview(id)
 const instructions={'Matrix':'Select one column in each row.','Highlight':'Tap three findings to highlight them.','Drop-down':'Choose one answer in each list.','Multiple response':'Select all that apply. Incorrect selections subtract a point.','Single choice':'Choose one answer.','Bow-tie':'Select 2 actions, 1 condition and 2 monitoring priorities.'}
 const bow=q.type==='Bow-tie'
 const sheet='<div class="ngSheet ngTask"><small>'+(n>1?stages[k]+'　 /　 ':'')+q.type+'</small><h2>'+esc(q.text)+'</h2><p>'+instructions[q.type]+'</p><div id="ngChoices">'+ngOptions(id,q,r.draft)+'</div><div class="ngFoot"><span role="status" id="ngStatus"></span><button class="primary" id="ngNext" onclick="ngSubmit('+id+','+k+')">'+(k+1===n?'Submit & review':'Submit & continue →')+'</button></div></div>'
 render('<div class="ng"><div class="ngHead">'+button('← All cases','ngLibrary()','link')+'<b>Question '+(k+1)+' of '+n+'</b></div><h1>'+c.title+'</h1><div class="ngSteps">'+c.questions.map((_,i)=>'<i class="'+(i<=k?'ngOn':'')+'"></i>').join('')+'</div><div class="'+(bow?'':'ngGrid')+'">'+ngChart(c,k)+sheet+'</div></div>',2)
 ngStatus(q,r.draft)
}
function ngStatus(q,a){
 $('ngNext').disabled=!ngComplete(q,a)
 $('ngStatus').textContent=a.flat().filter(Number.isInteger).length+' selected'
}
function ngPick(id,i,j){
 const r=ngRun(id),q=ngCases[id].questions[r.answers.length]
 if(!q)return
 const cap=ngGroups(q)[i][2],v=r.draft[i]||[]
 if(cap===1)r.draft[i]=j<0?[]:[j]
 else if(v.includes(j))r.draft[i]=v.filter(n=>n!==j)
 else if(cap&&v.length>=cap){$('ngStatus').textContent='Deselect one before changing your choice.';return}
 else r.draft[i]=v.concat(j)
 if(!q.rows&&q.type!=='Drop-down'){
  const buttons=document.querySelectorAll('#ngChoices section')[i].querySelectorAll('button')
  buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(r.draft[i].includes(n))))
 }
 ngStatus(q,r.draft);save()
}
function ngSubmit(id,k){
 const r=ngRun(id),q=ngCases[id].questions[k]
 if(!q||k!==r.answers.length||!ngComplete(q,r.draft))return
 r.answers.push(r.draft);r.draft=[];save();ngOpen(id)
}
function ngRetry(id){
 if(!confirm('Replace this result with a fresh attempt?'))return
 delete ngStore()[id];save();ngOpen(id)
}
function ngReview(id){
 const c=ngCases[id],r=ngRun(id)
 if(r.answers.length!==c.questions.length)return ngOpen(id)
 const parts=c.questions.map((q,k)=>{
  const a=r.answers[k],scores=ngScore(q,a)
  return '<details '+(k===0?'open':'')+'><summary>'+(c.questions.length===1?q.type:stages[k])+'　·　'+scores.join(' / ')+'</summary><h3>'+esc(q.text)+'</h3>'+ngGroups(q).map(([label,opts],i)=>'<p><b>'+esc(label)+'</b> '+(a[i]||[]).map(n=>ngClean(opts[n])).join(' · ')+'<br><span class="ngCorrect">Key — '+ngKeys(opts).map(n=>ngClean(opts[n])).join(' · ')+'</span></p>').join('')+'<p><b>Why it matters</b>　'+esc(q.why)+'</p><details><summary>Chart at this decision</summary>'+ngChart(c,k)+'</details></details>'
 }).join('')
 render('<div class="ng narrow">'+button('← All cases','ngLibrary()','link')+'<h1>'+c.title+'</h1><div class="ngHead"><h2>'+ngResult(id).join(' / ')+' practice points</h2>'+button('Try again','ngRetry('+id+')','secondary')+'</div>'+parts+'<a href="'+esc(c.source)+'" target="_blank" rel="noopener">Clinical reference ↗</a></div>',2)
}
`
export function addCases(source){
 const anchors=['function story(){',"'Case study','Review'",'<div class="statsRow">']
 if(anchors.some(a=>source.split(a).length!==2))return source
 return 'const ngCases='+JSON.stringify(scenarios)+';\n{const style=document.createElement("style");style.textContent='+JSON.stringify(css)+';document.head.appendChild(style)}\n'+runtime+'\n'+source
  .replace('function story(){','function story(){ngLibrary()}\nfunction ngOriginal(){')
  .replace("'Case study','Review'","'Next Gen','Review'")
  .replace('<div class="statsRow">','<section class="box flex"><div><div class="label">Next Gen · Owner preview</div><h2>Clinical judgment cases</h2>3 unfolding cases and 3 stand-alone items</div><button class="primary" onclick="ngLibrary()">Open cases →</button></section><div class="statsRow">')
}
