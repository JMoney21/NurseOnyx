import Frame from '../outreach/Frame'
import {articles} from '../outreach/content'
export const metadata={title:'Free NCLEX study plan and simulation guides | NurseOnyx',description:'Download a nursing study worksheet, review missed questions and plan a simulated medication debrief.'}
export default function Page(){return <Frame active="resources"><section className="hero"><div className="wide"><small>FREE RESOURCES</small><h1>Study and simulation guides</h1><a href="/nurseonyx-study.pdf" download className="cta">Download the 7-day study plan ↓</a></div></section>
 <section className="wide narrow space">{articles.map(([title,...paragraphs],i)=><article className="block" key={title}><b>{i===2?'Faculty':'Students'}</b><h2>{title}</h2>{paragraphs.map(t=><p key={t}>{t}</p>)}<a href={i===2?'/schools':'/challenge'}>{i===2?'Plan a lab demo':'Try the free challenge'} →</a></article>)}</section></Frame>}
