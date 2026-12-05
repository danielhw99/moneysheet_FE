import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'

type Group = { active: string | null; setActive: Dispatch<SetStateAction<string | null>> }
const Context=createContext<Group|null>(null)

export function InlineCreationGroup({children}:{children:ReactNode}) {
 const [active,setActive]=useState<string|null>(null)
 const value=useMemo(()=>({active,setActive}),[active])
 return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useInlineCreation() {
 const group=useContext(Context),id=useId()
 const [local,setLocal]=useState(false)
 const setActive=group?.setActive
 const setOpen=useCallback((open:boolean)=>{
  if(setActive)setActive(current=>open?id:current===id?null:current)
  else setLocal(open)
 },[setActive,id])
 useEffect(()=>()=>{setActive?.(current=>current===id?null:current)},[setActive,id])
 return [group?group.active===id:local,setOpen] as const
}
