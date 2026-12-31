'use client';

import {useEffect, useRef, useState} from 'react';
import './onyx-home.css';

import {Header, Footer} from './site/Chrome'
import {annualPrice, pricingUnit} from './site/info'

const views = [
  ['overview','Chart review','Review active orders and lab results alongside the patient’s vital signs. Ask students which findings change their priorities.'],
  ['flowsheets','Flowsheets','Students chart their assessment by hour. Compare two entries to see whether the record shows what changed.'],
  ['mar','Medication record','One dose is overdue. Another has been scanned but not yet documented as given. Ask students how they would follow up on each.']
]

function RequestForm(){
  const [state,setState]=useState('idle');
  async function submit(event){
    event.preventDefault();
    if(state==='sending') return;
    const body=JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    setState('sending');
    try{
      const res=await fetch('/api/demo-request',{method:'POST',headers:{'Content-Type':'application/json'},body});
      if(!res.ok || !(await res.json()).saved) throw Error();
      setState('done');
    } catch { setState('error'); }
  }
  if(state==='done') return <div role="status"><h2>Request received</h2><p>Thank you. Our team will follow up by email to arrange your demo.</p></div>;
  return <form onSubmit={submit}>
    <h2>Request a demo</h2>
    <p>See both sides of a case in 15 minutes. We’ll email you to arrange a time.</p>
    <label>Your name<input required autoComplete="name" name="name" maxLength={100} pattern=".*\S.*"/></label>
    <label>School or organization<input required name="school" autoComplete="organization" maxLength={160} pattern=".*\S.*"/></label>
    <label>Work email<input required type="email" autoComplete="email" name="email" maxLength={254}/></label>
    <input type="hidden" name="website" defaultValue=""/>
    <p className="nxFine">We use these details to arrange your demo. <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a> and <a href="/terms" target="_blank" rel="noopener noreferrer">terms of use</a>.</p>
    <button className="nxButton" disabled={state==='sending'}>{state==='sending'?'Sending…':'Send request →'}</button>
    {state==='error' && <p role="alert">We couldn’t save your request. Check your details and try again later.</p>}
  </form>;
}

export default function Home(){
  // Some email configurations return to the site root. Never forward tokens.
  useEffect(()=>{
    const fragment=new URLSearchParams(window.location.hash.slice(1))
    if(fragment.get('type')==='signup'||fragment.get('error_code')==='otp_expired'){
      const failed=fragment.has('error')||fragment.has('error_code')
      window.location.replace('/account?signup='+(failed?'expired':'confirmed'))
    }
  },[])
  const modal=useRef(null);
  const [panel,setPanel]=useState('')
  const [index,choose]=useState(0)
  const [screen,title,detail]=views[index]
  const preview='/screens/'+screen+'.webp?v=20261230'
  function open(which){
    setPanel(which)
    modal.current.showModal()
  }
  const demo=<button className="nxButton" onClick={()=>open('demo')}>Request a demo <span aria-hidden="true">→</span></button>
  return <>
    <Header onDemo={()=>open('demo')}/>
    <main className="nxHome">
      <section className="nxHero">
        <img className="nxLab" src="/onyx-lab.webp?v=20418" alt="Nursing simulation lab with a bedside monitor, barcode scanner and medication chart" fetchPriority="high"/>
        <div className="nxCopy">
          <div className="nxTag">Simulated EHR for nursing programs</div>
          <h1>Practice the shift.<br/><span>Own the bedside.</span></h1>
          <p>Students review orders, scan medications and chart care in a simulated EHR. Change the patient’s condition, then use their chart to debrief what they noticed and did.</p>
          <div className="nxActions">{demo}<button className="nxButton nxWatch" onClick={()=>open('video')}><span aria-hidden="true">▶︎</span> Watch walkthrough</button></div>
          <div className="nxRate"><b>{annualPrice}</b> {pricingUnit} <a href="#faculty">See pilot options ↓</a></div>
        </div>
      </section>
      <section id="platform" className="nxSplit">
        <div>
          <div className="nxTag">Inside NurseOnyx</div>
          <h2>Explore the EHR</h2>
          <p>Step through a fictional patient’s chart. No login needed.</p>
          <div className="nxSelect" role="group" aria-label="Choose a screen">
            {views.map(([id,name],i)=><button key={id} aria-pressed={i===index} onClick={()=>choose(i)}>{name}</button>)}
          </div>
          <p aria-live="polite">{detail}</p>
        </div>
        <button type="button" className="nxScreen" onClick={()=>open('screen')} aria-label={'Enlarge '+title}>
          <img src={preview} alt={title+' in the NurseOnyx student EHR'} width="1440" height={screen==='mar'?1340:900}/>
          <span>Enlarge screen</span>
        </button>
      </section>
      <section id="faculty">
        <div className="nxTag">For educators</div>
        <h2>Try one case with one class.</h2>
        <div className="nxSteps">
          <article><h3>01　Assign patients</h3><p>Choose a case your faculty already teach and give students their simulated assignments.</p></article>
          <article><h3>02　Change the vitals</h3><p>Adjust oxygen saturation on the bedside monitor or introduce a new order midway through the shift.</p></article>
          <article><h3>03　Debrief together</h3><p>Compare the student’s chart with a printable grading report. Ask what changed their priorities and where they documented it.</p></article>
        </div>
        <p>School access costs <b>{annualPrice} {pricingUnit}.</b> Start with a 15-minute demo or apply for a two-week pilot.</p>
        <div className="nxActions">{demo}<a href="/schools#pilot" className="nxButton nxWatch">Apply for a pilot →</a></div>
      </section>
      <section id="exam-prep" className="nxAbout">
        <div className="nxTag">For nursing students</div>
        <h2>NCLEX-RN® Prep + QBank</h2>
        <p>Try a clinical decision, see why the answer fits and focus your next quiz on what you missed. Explore eight lessons and 2,000 practice items, including variations on shared cases.</p>
        <a href="/products#prep">Explore the course and try three questions →</a>
      </section>
      <section id="about" className="nxAbout">
        <div className="nxTag">About NurseOnyx</div>
        <h2>Jamie Vaughn, RN</h2>
        <p>I’m a registered nurse from West Virginia and the founder of NurseOnyx. At shift change, I want to know what changed for my patient, what the last nurse did and what still needs attention.</p>
        <p>I built NurseOnyx so nursing students can practice answering those questions in a simulated electronic health record before they’re responsible for a real patient.</p>
        <a href="mailto:jamie@nurseonyx.com">Contact Jamie →</a>
      </section>
      <dialog ref={modal} aria-label={panel==='video'?'NurseOnyx walkthrough':panel==='screen'?title:'Request a demo'} onClose={()=>setPanel('')} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
        <div className={'nxPanel '+(panel==='video'?'nxMovie':panel==='screen'?'nxZoom':'')}>
          <button aria-label="Close" className="nxClose" onClick={()=>modal.current.close()}>×</button>
          {panel==='video'?<>
            <div className="nxMovieTitle">NurseOnyx walkthrough <a href="/nurseonyx-tour.mp4" target="_blank" rel="noopener noreferrer">Open video</a></div>
            <video controls playsInline autoPlay aria-label="NurseOnyx walkthrough" src="/nurseonyx-tour.mp4"/>
          </>:panel==='screen'?<>
            <div className="nxMovieTitle">{title}<a href={preview} target="_blank" rel="noopener noreferrer">Full size</a></div>
            <div className="nxPan" tabIndex={0}><img src={preview} alt={detail}/></div>
          </>:panel==='demo'?<RequestForm/>:null}
        </div>
      </dialog>
    </main>
    <Footer/>
  </>
}
