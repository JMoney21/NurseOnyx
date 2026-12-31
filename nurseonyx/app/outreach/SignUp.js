'use client'
import {useEffect,useState} from 'react'
const labels={challenge:'Join the free challenge',demo:'Request a demo',pilot:'Apply for a pilot',ambassador:'Student ambassador application'}
async function send(data){
 const r=await fetch('/api/marketing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.ok)throw Error(r.status===429?'Too many requests. Try again later.':'Please check your details and try again.')
 return r.json()
}
function Referral({code}){
 const [earned,set]=useState(false),[msg,notify]=useState('')
 const link='https://www.nurseonyx.com/challenge?ref='+code
 async function refresh(){try{const r=await send({check:code});set(r.earned);notify(r.earned?'':'No new sign-ups yet.')}catch{notify('Try checking again later.')}}
 return <div className="block"><h3>Study with a classmate</h3><p>Share your link. When one new student joins through it, check here to download a missed-question worksheet. Keep this browser to check your reward.</p>
 <label>Referral link<input readOnly value={link} onFocus={e=>e.target.select()}/></label>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link);notify('Copied')}catch{notify('Select and copy the link above.')}}}>Copy link</button>{' '}
 {earned?<a href="/nurseonyx-review.pdf" download>Download worksheet ↓</a>:<button type="button" className="light" onClick={refresh}>Check reward</button>}
 <p role="status">{msg}</p></div>
}
export default function SignUp({kind}){
 const student=kind==='challenge'
 const [code,setCode]=useState(''),[done,finish]=useState(false),[message,msg]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>{if(student)try{setCode(localStorage.getItem('onyx-ref')||'')}catch{}},[student])
 async function submit(e){
  e.preventDefault()
  if(busy)return
  const data=Object.fromEntries(new FormData(e.currentTarget))
  const query=new URLSearchParams(location.search)
  setBusy(true);msg('')
  try{
   const result=await send({...data,kind,ref:query.get('ref'),reminders:data.reminders==='on',launch:data.launch==='on'})
   if(!result.saved)throw Error('Please try again.')
   if(student&&result.code){setCode(result.code);try{localStorage.setItem('onyx-ref',result.code)}catch{}}
   finish(true)
  }catch(error){msg(error.message)}finally{setBusy(false)}
 }
 return <div className="block" id={student?"signup":undefined}>{done?<div role="status"><h2>{student?'Your plan is ready':'Request received'}</h2><p>{student?'Start with Day 1 above. A referral link is issued on first sign-up only. Returning students can find it in the original browser.':kind==='demo'?'Your preferred time is a request. We’ll confirm availability by email.':'We’ll review your application and follow up by email.'}</p></div>:
 <form onSubmit={submit}>
 <h2>{labels[kind]}</h2>
 <p>{student?'Get a personal referral link. The study plan is free with or without email updates.':kind==='demo'?'Choose a preferred time for a 15-minute walkthrough. We’ll confirm by email.':kind==='pilot'?'Propose a two-week trial for one class. Pilot placements require confirmation.':'Share study resources with classmates. Applying does not guarantee a position or compensation.'}</p>
 <div className="fields"><label>Name<input name="name" autoComplete="name" maxLength={100} required/></label><label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required/></label></div>
 {!student&&<label>School or program<input name="school" maxLength={160} required/></label>}
 {kind==='demo'&&<label>Preferred date and time (Eastern time)<input type="datetime-local" name="time" required/></label>}
 {kind==='pilot'&&<><label>Students in the lab<input name="size" type="number" min="1" max="500" required/></label><label>Skill to practice<input name="skill" maxLength={180} required/></label></>}
 {kind==='ambassador'&&<label>How would you share NurseOnyx with classmates?<input name="idea" maxLength={450} required/></label>}
 <label>How did you hear about us?<select name="source">{['Direct','Instagram','Facebook','Classmate','School website'].map(v=><option key={v}>{v}</option>)}</select></label>
 <input type="hidden" name="website" value="" readOnly/>
 {student&&<><label><input type="checkbox" name="reminders"/> I’d like seven daily study emails when reminders launch.</label><label><input type="checkbox" name="launch"/> Email me when NCLEX Prep opens for enrollment.</label></>}
 <p className="fine">We store these details to manage your request{student?' and any email preferences you select':''}. Leave out patient information. <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a> and <a href="/terms" target="_blank" rel="noopener noreferrer">terms of use</a>. <a href="mailto:jamie@nurseonyx.com">Change preferences or request removal</a>.</p>
 <button disabled={busy}>{busy?'Saving…':student?'Join free →':'Submit request →'}</button><p role="alert">{message}</p></form>}
 {student&&code&&<Referral code={code}/>}</div>
}
