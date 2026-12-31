import {annualPrice,pricingUnit} from '../site/info'
import Frame from '../outreach/Frame'
import SignUp from '../outreach/SignUp'

export const metadata={title:'Simulated EHR for nursing schools | NurseOnyx',description:'Explore a simulated nursing shift from chart review to SBAR handoff. See student documentation, instructor controls and grading in a 15-minute faculty demo.'}

const features=[
 ['Plan the shift','Students open their assigned charts, review provider notes, labs and imaging, then use the Brain to organize hourly tasks across patients.'],
 ['Assess and chart','Document head-to-toe assessments, vital signs, Braden scores, intake and output, wound care, and lines, drains and airways on a body map.'],
 ['Respond to changes','Follow bedside telemetry, acknowledge new orders, check results and update the nursing care plan as the scenario unfolds.'],
 ['Give medications','Review due times in the electronic medication administration record (MAR), verify the patient and medication by barcode and document the simulated dose.'],
 ['Communicate and hand off','Write nursing notes, message the simulated care team and organize a handoff using situation, background, assessment and recommendation (SBAR).'],
 ['Teach and debrief','Faculty manage cohorts, assign patients, adjust vital signs and introduce timed orders. Review chart entries alongside printable grading reports to discuss what students noticed and did.']
]

export default function Page(){return <Frame active="schools">
 <section className="hero"><div className="wide flex"><div><small>NURSEONYX　 /　 FOR NURSING PROGRAMS</small>
 <h1>One patient chart.<br/><em>A full nursing shift.</em></h1>
 <p>Give students a simulated electronic health record (EHR) where they can plan care, respond to a changing patient and hand off to the next nurse. See both sides of the chart in a 15-minute faculty demo.</p>
 <p className="schoolRate"><b>{annualPrice}</b> {pricingUnit}</p>
 <div className="schoolButtons"><a className="cta" href="#demo">Request a demo →</a><a className="cta ghost" href="#pilot">Apply for a pilot →</a></div></div>
 <aside className="block report"><h3>Inside a simulation</h3><p>Sample patient · Heart failure</p><hr/>
 <div><b>07:00</b>　Review overnight notes and labs.</div>
 <div><b>07:10</b>　Chart the respiratory assessment.</div>
 <div><b>07:15</b>　Faculty change the oxygen saturation.</div>
 <div><b>07:20</b>　Report the change using SBAR.</div>
 <div><b>07:25</b>　Acknowledge a new order.</div>
 <div><b>07:30</b>　Document the reassessment.</div>
 <hr/><p>Debrief question · What changed your priorities, and where can we see that in the chart?</p></aside></div></section>
 <section className="wide space"><h2>What students and faculty can do</h2><p><a href="/#platform">See the student chart, flowsheets and medication record →</a></p>
 <div className="tri">{features.map(([title,body],i)=><article className="block" key={title}><b>0{i+1}</b><h3>{title}</h3><p>{body}</p></article>)}</div>
 <h2>Try it with one class</h2><p>Bring a case your faculty already teach. We’ll walk through the student chart and instructor controls together, then help you choose what to evaluate during a two-week pilot.</p></section>
 <section className="wide fields schoolForms"><div id="demo"><SignUp kind="demo"/></div><div id="pilot"><SignUp kind="pilot"/></div></section>
 </Frame>}
