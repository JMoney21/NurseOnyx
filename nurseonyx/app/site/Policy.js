import {Header,Footer} from './Chrome'
import './policy.css'

export function Contact(){
  return <a href="mailto:jamie@nurseonyx.com">jamie@nurseonyx.com</a>
}

export default function Policy({title,children}){
  return <>
    <Header/>
    <main className="noxPolicy">
      <small>Effective <time dateTime="2026-12-30">December 30, 2026</time></small>
      <h1>{title}</h1>
      {children}
      <p>Questions? Contact Jamie Vaughn at <Contact/>.</p>
    </main>
    <Footer/>
  </>
}
