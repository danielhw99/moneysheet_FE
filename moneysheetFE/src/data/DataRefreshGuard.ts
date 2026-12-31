import {createContext} from 'react'

// Session revalidation may refresh finance data, but must not replace an active draft.
export const DataRefreshGuard=createContext<((key:symbol,dirty:boolean)=>()=>void)|null>(null)
