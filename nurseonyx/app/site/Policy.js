import {Header,Footer} from './Chrome'
import './policy.css'

export function Contact(){
  return <a href="mailto:jamie@nurseonyx.com">jamie@nurseonyx.com</a>
}

export default function Policy({title,children}){
  return <>
    <Header/>
    <main className="noxPolicy">
      <small>Draft for review · December 30, 2026</small>
      <h1>{title}</h1>
      {children}
      <p>Questions? Contact Jamie Vaughn at <Contact/>.</p>
    </main>
    <Footer/>
  </>
}
