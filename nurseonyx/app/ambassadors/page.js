import Frame from '../outreach/Frame'
import SignUp from '../outreach/SignUp'
export const metadata={title:'Student ambassador program | NurseOnyx',description:'Apply to share NurseOnyx study tools with your nursing class.'}
export default function Page(){return <Frame active="ambassadors"><section className="hero"><div className="wide"><small>STUDENT AMBASSADORS</small><h1>Bring a study group together.</h1><p>Try the free challenge, introduce your class to a study tool and tell us what would make it more useful.</p><a className="cta" href="/challenge">Explore the challenge →</a></div></section><div className="wide narrow space"><SignUp kind="ambassador"/></div></Frame>}
