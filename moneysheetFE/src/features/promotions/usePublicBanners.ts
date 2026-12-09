import { useEffect, useState } from 'react'
import { bannerApi } from '../../data/bannerApi'
import type { Placement, PublicBanner, PublicBanners } from '../banners/model'

export function usePublicBanners(placement:Placement,enabled:boolean,api:{list:(placement:Placement)=>Promise<PublicBanners>}=bannerApi):PublicBanner[] {
 const [state,setState]=useState<{placement:Placement;items:PublicBanner[]}>({placement,items:[]})
 useEffect(()=>{
  if(!enabled)return
  let active=true,sequence=0,next:string|null=null,timer:number|undefined
  setState({placement,items:[]})
  const refresh=async()=>{
   const ticket=++sequence;window.clearTimeout(timer)
   if(next&&Date.parse(next)<=Date.now())setState({placement,items:[]})
   try{
    const response=await api.list(placement)
    if(!active||ticket!==sequence)return
    setState({placement,items:response.items});next=response.nextChangeAt
    if(next){const delay=Date.parse(next)-Date.now();timer=window.setTimeout(()=>{setState({placement,items:[]});void refresh()},delay<=0?30000:Math.min(delay,86400000))}
   }catch{
    if(active&&ticket===sequence){next=null;setState({placement,items:[]})}
   }
  }
  const focus=()=>{if(document.visibilityState==='visible')void refresh()}
  void refresh();window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus)
  return()=>{active=false;sequence++;window.clearTimeout(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)}
 },[placement,enabled,api])
 return enabled&&state.placement===placement?state.items:[]
}
