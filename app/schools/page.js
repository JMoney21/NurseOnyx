import Frame from '../outreach/Frame'
import SignUp from '../outreach/SignUp'
export const metadata={title:'Nursing school simulation demos and pilots | NurseOnyx',description:'Request a 15-minute demonstration of simulated medication administration, documentation and faculty debriefing.'}
export default function Page(){return <Frame active="schools">
 <section className="hero"><div className="wide flex"><div><small>NURSEONYX　 /　 FOR NURSING PROGRAMS</small>
 <h1>What happened before<br/><em>the student rescanned?</em></h1>
 <p>Walk through a simulated medication pass from the student’s chart to the printable grading report in 15 minutes.</p>
 <a className="cta" href="#demo">Request a demo →</a>{' '}<a className="cta ghost" href="#pilot">Apply for a pilot →</a></div>
 <aside className="block report"><div className="flex"><h3>Scan safety report</h3><b>Sample case</b></div><p>Simulation lab　 /　 Student 01</p>
 <hr/><div>09:01　Wrong wristband scanned <strong>−10</strong></div><div>09:02　Patient identity verified <strong>✓</strong></div><div>09:04　Medication verified <strong>✓</strong></div>
 <h3>Scan safety grade <strong>90 / 100</strong></h3></aside></div></section>
 <section className="wide space"><h2>A pilot built around one lab</h2><p>Choose a class, a faculty lead and a skill to evaluate.</p>
 <div className="tri">{[['Plan a session','Pick a time for a guided walkthrough. Bring a scenario your faculty already use.'],['Run a case','Students chart in a simulated EHR as faculty introduce timed orders.'],['Debrief with evidence','Look at scan errors and documentation. Decide whether to expand the pilot.']].map(([t,d],i)=><article className="block" key={t}><b>0{i+1}</b><h3>{t}</h3><p>{d}</p></article>)}</div></section>
 <section className="wide fields"><div id="demo"><SignUp kind="demo"/></div><div id="pilot"><SignUp kind="pilot"/></div></section>
 </Frame>}
