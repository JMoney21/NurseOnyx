import {Header,Footer} from '../site/Chrome'
import './outreach.css'

export default function Frame({children,active}){
  return <>
    <Header active={active}/>
    <main className="outreach">
      {children}
       {active!=='schools'&&<div className="wide fine disclosure">Independent educational material. No affiliation with NCSBN. Practice scores do not predict exam results.</div>}
    </main>
    <Footer/>
  </>
}
