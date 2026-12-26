// This runs in the authenticated course, after the private bundle has passed its digest check.
const panel=String.raw`
function noxReadiness(history){
 const checks=history.filter(r=>r.check===true && !r.adapt && r.exam===true &&
  Array.isArray(r.list) && Array.isArray(r.attempt) && r.list.length===40 &&
  r.attempt.length===40 && new Set(r.list).size===40 &&
  r.list.every((id,j)=>Number.isInteger(id)&&Q[id]?.no&&typeof r.attempt[j]==='string' &&
   /^[0-4]+$/.test(r.attempt[j]) && [...r.attempt[j]].every(i=>Q[id].opts[i]) &&
   [...new Set(r.attempt[j])].sort().join('')===r.attempt[j]) &&
  modules.every((_,k)=>r.list.filter(id=>Q[id].m===k).length===5)).slice(0,3)
 const seen=new Set(), areas=modules.map(([name],k)=>({name,k,n:0,hits:0}))
 // Only the most recent response to a repeated item contributes to the combined score.
 for(const r of checks)r.list.forEach((id,j)=>{
  if(seen.has(id))return
  seen.add(id)
  const area=areas[Q[id].m]
  area.n++
  if(Q[id].key===r.attempt[j])area.hits++
 })
 const scores=checks.map(r=>correct(r)).reverse()
 const hits=areas.reduce((sum,a)=>sum+a.hits,0)
 const weak=areas.filter(a=>a.hits<a.n).sort((a,b)=>a.hits/a.n-b.hits/b.n||b.n-a.n)[0]
 return {scores,hits,count:seen.size,weak,areas}
}
function noxPanel(history=state.history){
 const {scores,hits,count,weak,areas}=noxReadiness(history)
 const countLabel=scores.length+' completed check'+(scores.length===1?'':'s')
 const rate=count?Math.round(hits/count*100):0
 const delta=scores.length>1?(scores.at(-1)-scores.at(-2))*2.5:null
 const trend=delta===null?'Complete another check to see change.':delta===0?'Same score as the prior check.':(delta>0?'Up ':'Down ')+Math.abs(delta)+' percentage points since the prior check.'
 let html='<section class="nr" aria-label="NCLEX practice readiness"><div class="nrHead"><h2>NCLEX-RN readiness</h2><span>Practice results</span></div>'
 if(!count){
  html+='<div class="nrEmpty"><strong>Set your baseline</strong><p>Answer 40 questions across eight areas to see your strengths and where to focus next.</p>'+button(state.run?.check?'Resume readiness check':'Start readiness check',state.run?.check?'question()':'assessment(false)','primary')+'</div>'
 }else{
  html+='<div class="nrGrid"><div class="nrScore"><div class="nrRing" style="--fill:'+rate+'%"><b>'+rate+'%</b></div><div><strong>Practice accuracy</strong><p>'+hits+' of '+count+' unique items correct</p><small>'+countLabel+'</small></div></div>'
  html+='<div><small>Recent checks · oldest first</small><div class="nrPlot">'+scores.map(n=>'<div><b>'+n+'/40</b><div><i style="width:'+n*2.5+'%"></i></div></div>').join('')+'</div><p>'+trend+'</p></div>'
  html+='<div><small>'+(weak?'Focus next':'Next step')+'</small><strong>'+ (weak?esc(weak.name):'Try a fresh set')+'</strong><p>'+(weak?weak.hits+' of '+weak.n+' correct in this area.':'All reviewed answers were correct.')+'</p>'+ (weak?button('Practice 5 questions →','drill('+weak.k+')','primary'):button('New readiness check','assessment(false)','primary'))+'</div></div>'
  html+='<details><summary>See all eight areas and scoring</summary><p>Uses up to three completed 40-question readiness checks in your recent history. Each question counts once using its latest response. Each check above shows its original score. Other quizzes and adaptive sets are excluded.</p>'+areas.map(a=>'<div class="nrArea"><span>'+esc(a.name)+'</span><b>'+a.hits+' / '+a.n+'</b></div>').join('')+'</details>'
 }
 return html+'<div class="nrNote"><b>NCLEX pass probability unavailable.</b> NurseOnyx practice scores have not been validated against actual exam outcomes. The NCLEX estimates ability using question difficulty. <a href="https://www.nclex.com/passing-standard.page" target="_blank" rel="noopener">How scoring works ↗</a></div></section>'
}
`
const css=`
.nr{background:white;border:1px solid #d7dee6;border-radius:18px;overflow:hidden;margin:22px 0;color:#13243b;text-align:left}
.nr .nrHead{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#112137;padding:16px 24px;color:white}
.nr .nrHead h2{font-size:21px;letter-spacing:-.6px;color:white;margin:0}
.nr .nrHead span,.nr small{font-size:11px;letter-spacing:1px;text-transform:uppercase;font-weight:750;color:#58697b}
.nr .nrHead span{color:#ffd150}
.nrGrid{display:grid;grid-template-columns:1.1fr 1fr 1fr;padding:24px 0}
.nrGrid>div{padding:0 24px;min-width:0}
.nrGrid>div+div{border-left:1px solid #e3e7eb}
.nr .nrScore{display:flex;align-items:center;gap:16px}
.nrRing{width:108px;height:108px;flex:none;display:grid;place-items:center;background:conic-gradient(#efb300 var(--fill),#edf0f4 0);border-radius:50%}
.nrRing b{display:grid;place-items:center;background:white;width:88px;height:88px;border-radius:50%;font-size:29px;letter-spacing:-1px}
.nr strong{font-size:17px;display:block;line-height:1.3;margin:4px 0}
.nr p{font-size:14px;line-height:1.45;color:#53647a;margin:5px 0 9px}
.nr .primary{color:#142134;background:#ffcf3e;padding:10px 14px;border-radius:9px;font-size:14px}
.nrPlot{margin-top:7px}
.nrPlot>div,.nrArea{display:flex;align-items:center;gap:10px;font-size:13px;padding:2px 0}
.nrPlot b{min-width:45px;font-variant-numeric:tabular-nums}
.nrPlot>div>div{background:#eef1f5;height:8px;border-radius:8px;flex:1}
.nrPlot i{display:block;background:#94a7bd;height:100%;border-radius:8px}
.nrPlot>div:last-child i{background:#176d72}
.nr .nrNote{background:#f5f7fa;color:#4e6075;font-size:13px;padding:14px 24px}
.nrEmpty{padding:20px 24px}
.nr details{padding:12px 24px;margin:0;border:0;border-top:1px solid #e7eaf0;border-radius:0;font-size:14px}
.nr summary{cursor:pointer;font-weight:700}
.nrArea{justify-content:space-between;border-top:1px solid #ecf0f4;padding:8px 0}
.nrArea b{white-space:nowrap}
.nr{container-type:inline-size}
@container (max-width:900px){.nrGrid{grid-template-columns:1fr;padding:0}.nrGrid>div{padding:16px 20px}.nrGrid>div+div{border:0;border-top:1px solid #edf1f6}.nr .nrHead{flex-wrap:wrap;padding:14px 20px}.nrRing{width:92px;height:92px}.nrRing b{width:74px;height:74px;font-size:24px}.nr .nrNote{padding:14px 20px}}
`
export function addReadiness(source){
 const slots=[
  ['<div class="statsRow">','${noxPanel()}<div class="statsRow">'],
  ['<h1>Progress</h1>','<h1>Progress</h1>\'+noxPanel()+\''],
  ["(r.check||r.adapt?breakdown(r):'')","(r.check?noxPanel(state.history.slice(idx)):'')+(r.check||r.adapt?breakdown(r):'')"]
 ]
 // A later course release with a different UI should still open.
 if(slots.some(([anchor])=>source.split(anchor).length!==2))return source
 for(const [anchor,replacement] of slots)source=source.replace(anchor,()=>replacement)
 return panel+'\n{const sheet=document.createElement("style");sheet.textContent='+JSON.stringify(css)+';document.head.appendChild(sheet)}\n'+source
}
