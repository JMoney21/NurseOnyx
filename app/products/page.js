import {available} from "../api/store/sales.mjs"
import Storefront from "./Storefront"

export const dynamic="force-dynamic"
export default async function Products(){
  const db=process.env.NEXT_PUBLIC_SUPABASE_URL
  const apikey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  try{
    const res=await fetch(db+"/rest/v1/nox_products?published=eq.true&select=id,name,description,category,cents,icon&order=id.asc",{
      headers:{apikey},cache:"no-store",signal:AbortSignal.timeout(10000)
    })
    if(!res.ok)throw Error("Unavailable")
    return <Storefront items={await res.json()} selling={await available()}/>
  }catch{
    return <main style={{padding:40}}><h1>Store temporarily unavailable</h1><a href="/products">Retry</a> · <a href="/account">My courses</a></main>
  }
}
