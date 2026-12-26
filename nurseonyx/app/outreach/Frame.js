import './outreach.css'
export default function Frame({children,active}){
 return <main className="outreach">
 <header><div className="wide flex"><a href="/"><img src="/gold-brand.webp" alt="NurseOnyx" width="188" height="46"/></a>
 <nav>{[['challenge','Student challenge'],['resources','Free guides'],['schools','For schools'],['ambassadors','Ambassadors'],['account','My account']].map(([url,title])=><a key={url} href={'/'+url} aria-current={active===url?'page':undefined}>{title}</a>)}</nav></div></header>
 {children}
 <footer className="wide">Independent educational material · No affiliation with NCSBN · For simulation only. Practice scores do not predict exam results. <a href="mailto:jamie@nurseonyx.com">Contact NurseOnyx</a></footer></main>
}
