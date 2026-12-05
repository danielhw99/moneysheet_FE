import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
type Placement='home'|'daily'
type Visibility={hidden:Partial<Record<Placement,boolean>>;hide:(placement:Placement)=>void}
const Context=createContext<Visibility|null>(null)
export function PromotionVisibilityProvider({children}:{children:ReactNode}) {
 const [hidden,setHidden]=useState<Visibility['hidden']>({})
 const hide=useCallback((placement:Placement)=>setHidden(previous=>({...previous,[placement]:true})),[])
 const value=useMemo(()=>({hidden,hide}),[hidden,hide])
 return <Context.Provider value={value}>{children}</Context.Provider>
}
export function usePromotionVisibility(placement:Placement) {
 const context=useContext(Context),[local,setLocal]=useState(false)
 const hide=context?.hide
 const dismiss=useCallback(()=>{if(hide)hide(placement);else setLocal(true)},[hide,placement])
 return [context?!!context.hidden[placement]:local,dismiss] as const
}
