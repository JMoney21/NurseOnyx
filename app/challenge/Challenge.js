'use client'
import {useState,useEffect} from 'react'
import {plan} from '../outreach/content'
export default function Challenge(){
 const [selected,pick]=useState(0),[done,save]=useState([]),[warning,warn]=useState(false)
 useEffect(()=>{try{const items=JSON.parse(localStorage.getItem('nox-week')||'[]');if(Array.isArray(items)){const valid=plan.map((_,i)=>i).filter(i=>items.includes(i));save(valid);pick(plan.findIndex((_,i)=>!valid.includes(i))<0?0:plan.findIndex((_,i)=>!valid.includes(i)))}}catch{warn(true)}},[])
 function toggle(){
  const next=done.includes(selected)?done.filter(i=>i!==selected):[...done,selected]
  save(next);try{localStorage.setItem('nox-week',JSON.stringify(next))}catch{warn(true)}
 }
 const [,title,a,b]=plan[selected]
 return <>
 <section className="hero"><div className="wide flex"><div><small>FREE　 /　 7-DAY STUDY CHALLENGE</small><h1>Seven days of NCLEX® practice</h1><p>Take one short study break each day. Start with three free questions, then use the explanations to plan your next session.</p></div>
 <aside className="progress"><small>YOUR PROGRESS</small><h2>{done.length} of 7 days</h2><div>{plan.map((_,i)=><i key={i} className={done.includes(i)?'complete':''}/>)}</div>{warning?'Progress is temporary.':done.length===7?'Week complete. Review your notes.':'Progress saved on this device.'}</aside></div></section>
 <section className="wide split">
 <div><h2>Your daily plan</h2><p>Select a day to get started.</p>{plan.map(([topic],i)=><button className="step" key={i} aria-pressed={selected===i} onClick={()=>pick(i)}>{done.includes(i)?'✓':'0'+(i+1)}　{topic} <span>›</span></button>)}</div>
 <article className="block"><div className="flex"><b>DAY 0{selected+1}</b><span>10 minutes</span></div><h2>{title}</h2><p>{a}</p><p>{b}</p>
 <a className="cta" href={[0,2,3].includes(selected)?'/products#quiz':'/nurseonyx-study.pdf'}>{[0,2,3].includes(selected)?'Try 3 free questions →':'Open study sheet ↓'}</a>{' '}
 <button className="light" onClick={toggle}>{done.includes(selected)?'Mark incomplete':'Mark complete ✓'}</button>
 <hr/><div className="flex"><div><h3>Want the next challenge in your inbox?</h3><p>Choose your reminders and get a share link.</p></div><a className="cta dark" href="#signup">Join free →</a></div></article>
 </section></>
}
