'use client'
import {useRef} from 'react'
import './chrome.css'

const pages = [
  ['/#platform','Inside the EHR'], ['/schools','For schools'], ['/#about','About'],
  ['/products','Products'], ['/resources','Free guides'], ['/account','My account']
]
export function Header({active, onDemo}){
  const menu = useRef(null)
  const links = pages.map(([url,label])=><a key={url} href={url}
    aria-current={url==='/'+active?'page':undefined}>{label}</a>)
  const demo = onDemo
    ? <button type="button" className="siteDemo" onClick={onDemo}>Request a demo</button>
    : <a className="siteDemo" href={active==='schools'?'#demo':'/schools#demo'}>Request a demo</a>
  return <header className="siteHead">
    <div className="siteRow">
      <a className="siteBrand" href="/" aria-label="NurseOnyx home"><img src="/gold-brand.webp" width="385" height="94" alt="NurseOnyx"/></a>
      <nav aria-label="Main">{links}</nav>
      <a href="/portal" className="siteLogin">Portal login</a>
      {demo}
      <details ref={menu} onKeyDown={e=>{
        if(e.key==='Escape'){menu.current.open=false;menu.current.querySelector('summary').focus()}
      }}>
        <summary>Menu</summary>
        <nav aria-label="Mobile" onClick={()=>{menu.current.open=false}}>{links}{demo}</nav>
      </details>
    </div>
  </header>
}

export function Footer(){
  return <footer className="siteFoot">
    <div className="siteRow">
      <div><strong>NurseOnyx Clinical Education Systems</strong>
        <p>For educational simulation only. Use fictional patient data.</p>
        <a href="mailto:jamie@nurseonyx.com">jamie@nurseonyx.com</a>
      </div>
      <nav aria-label="More links">
        <a href="/schools#pilot">School pilots</a><a href="/challenge">Student challenge</a>
        <a href="/ambassadors">Ambassadors</a><a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a>
      </nav>
    </div>
  </footer>
}
