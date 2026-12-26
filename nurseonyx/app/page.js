'use client';

import {useRef, useState} from 'react';
import './onyx-home.css';

const audiences = [
  ['Students','Scan medications and document care.','Explore the EHR','/clinical'],
  ['Instructors','Change vital signs as the scenario unfolds.','See faculty tools','#faculty']
];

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
    <p>Tell us who to contact about a walkthrough for your program.</p>
    <label>Your name<input required autoComplete="name" name="name" maxLength={100} pattern=".*\S.*"/></label>
    <label>School or organization<input required name="school" autoComplete="organization" maxLength={160} pattern=".*\S.*"/></label>
    <label>Work email<input required type="email" autoComplete="email" name="email" maxLength={254}/></label>
    <input type="hidden" name="website" defaultValue=""/>
    <button className="nxButton" disabled={state==='sending'}>{state==='sending'?'Sending…':'Send request →'}</button>
    {state==='error' && <p role="alert">We couldn’t save your request. Check your details and try again later.</p>}
  </form>;
}

export default function Home(){
  const modal=useRef(null);
  const menu=useRef(null);
  const [panel,setPanel]=useState('');
  function open(which){
    menu.current.open=false;
    setPanel(which);
    modal.current.showModal();
  }
  const links=<><a href="#platform">Platform</a><a href="#faculty">For Educators</a><a href="/products">Products</a><a href="#about">About</a><a href="/account">My Account</a></>;
  const demo=<button className="nxButton" onClick={()=>open('demo')}>Request a Demo <span aria-hidden="true">→</span></button>;
  return <main className="nxHome">
    <header>
      <a href="/" className="nxLogo"><img src="/gold-brand.webp" alt="NurseOnyx Clinical Education Systems"/></a>
      <nav>{links}</nav>
      <a className="nxLogin" href="/portal">Portal Login</a>
      {demo}
      <details ref={menu}><summary aria-label="Menu">☰</summary><nav onClick={()=>menu.current.open=false}>{links}{demo}</nav></details>
    </header>
    <section className="nxHero">
      <img className="nxLab" src="/onyx-lab.webp" alt="Simulation lab with a medication record, bedside monitor and barcode scanner" fetchPriority="high"/>
      <div className="nxCopy">
        <div className="nxTag">Nursing Simulation EHR</div>
        <h1>Practice the shift.<br/><span>Own the bedside.</span></h1>
        <p>Students scan medications, chart assessments, and respond to changing vital signs in one simulated patient record.</p>
        <div className="nxActions">{demo}<button className="nxButton nxWatch" onClick={()=>open('video')}><span aria-hidden="true">▶</span> Watch Walkthrough</button></div>
      </div>
    </section>
    <aside className="nxShopLink" aria-label="Featured product">
      <div><small>Free seven-day study challenge</small><h2>NCLEX-RN® Prep + QBank</h2><p>Start with three free questions and a printable study plan.</p></div>
      <a className="nxButton" href="/challenge">Start the challenge <span aria-hidden="true">→</span></a>
    </aside>
    <section id="platform">
      <h2>One simulation. Two perspectives.</h2>
      <div className="nxGrid">{audiences.map(([title,desc,link,url],i)=>
        <a key={title} href={url}>
          <div><h3>For {title}</h3><p>{desc}</p><strong>{link} →</strong></div>
          <img src={'/onyx-'+i+'.webp'} alt=""/>
        </a>)}</div>
    </section>
    <section id="faculty">
      <div className="nxTag">For educators</div>
      <h2>Run a shift in your simulation lab.</h2>
      <div className="nxSteps">
        <article><h3>01 · Assign patients</h3><p>Organize students by cohort and give each student a simulated patient assignment.</p></article>
        <article><h3>02 · Change the vitals</h3><p>Adjust a patient’s condition and let students spot the change on the bedside monitor.</p></article>
        <article><h3>03 · Debrief together</h3><p>Use the medication record, flowsheets, and notes to discuss what students noticed and documented.</p></article>
      </div>{demo} <a href="/schools#pilot" className="nxButton">Apply for a pilot →</a>
    </section>
    <footer id="about"><strong>About NurseOnyx</strong><p>NurseOnyx brings charting, barcode scanning, and bedside monitoring together for nursing education. For simulation with fictional patients only.</p><a href="/resources">Free guides →</a> · <a href="/ambassadors">Ambassadors →</a> · <a href="/schools">For schools →</a> · <a href="/account">My account →</a> · <a href="/portal">Portal Login →</a></footer>
    <dialog ref={modal} aria-label={panel==='video'?'NurseOnyx platform walkthrough':'Request a demo'} onClose={()=>setPanel('')} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <div className={'nxPanel '+(panel==='video'?'nxMovie':'')}>
        <button aria-label="Close" className="nxClose" onClick={()=>modal.current.close()}>×</button>
        {panel==='video'?<>
          <div className="nxMovieTitle">NurseOnyx walkthrough <a href="/nurseonyx-tour.mp4" target="_blank" rel="noopener noreferrer">Open video ↗</a></div>
          <video controls playsInline autoPlay aria-label="NurseOnyx walkthrough with captions" src="/nurseonyx-tour.mp4"/>
        </>:panel==='demo'?<RequestForm/>:null}
      </div>
    </dialog>
  </main>;
}


