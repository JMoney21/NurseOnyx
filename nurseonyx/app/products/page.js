import {available} from '../api/store/sales.mjs'
import Storefront from './Storefront'
import {Header,Footer} from '../site/Chrome'

export const metadata={
  title:'Nursing study tools and NCLEX-RN® practice | NurseOnyx',
  description:'Explore 2,000 NCLEX-RN® practice items, eight lessons and a six-part case. Try three sample questions free or sign in to continue your course.'
}
export const dynamic='force-dynamic'

export default async function Products(){
  const db=process.env.NEXT_PUBLIC_SUPABASE_URL
  const apikey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  let items=null
  try{
    const res=await fetch(db+'/rest/v1/nox_products?published=eq.true&select=id,name,description,category,cents,icon&order=id.asc',{
      headers:{apikey},cache:'no-store',signal:AbortSignal.timeout(10000)
    })
    if(res.ok){
      const result=await res.json()
      if(Array.isArray(result))items=result
    }
  }catch{
    // Keep the free resources accessible during a catalog outage.
  }
  const selling=items?.some(p=>p.id===1 && p.cents===4900) ? await available() : false
  return <>
    <Header active="products"/>
    <Storefront items={items} selling={selling}/>
    <Footer/>
  </>
}
