import {useCallback,useEffect,useRef,useState} from 'react'
import {ApiError} from '../../api/httpClient'
import {createAccountPolicyApi,type AccountPolicy} from '../../data/accountPolicyApi'
import {useAuth} from '../auth/AuthProvider'

const api=createAccountPolicyApi()
export function useAccountPolicy(){
 const auth=useAuth(),owner=auth.profile?.id??null,key=owner+':'+auth.sessionKey
 const latest=useRef(key);latest.current=key
 const active=useRef(false),sequence=useRef(0),request=useRef<{key:string;promise:Promise<void>}|null>(null)
 const [state,setState]=useState<{key:string;value:AccountPolicy|null;loading:boolean;error:boolean}>({key,value:null,loading:true,error:false})
 const refresh=useCallback(()=>{
  if(request.current?.key===key)return request.current.promise
  if(!owner||!active.current)return Promise.resolve()
  const ticket=++sequence.current
  setState(previous=>({key,value:previous.key===key?previous.value:null,loading:true,error:false}))
  const promise=(async()=>{
   try{
    const value=await api.read(owner)
    if(active.current&&latest.current===key&&sequence.current===ticket)setState({key,value,loading:false,error:false})
   }catch{
    if(active.current&&latest.current===key&&sequence.current===ticket)setState({key,value:null,loading:false,error:true})
   }finally{if(sequence.current===ticket)request.current=null}
  })()
  request.current={key,promise}
  return promise
 },[key,owner])
 useEffect(()=>{
  active.current=true;void refresh()
  const visible=()=>{if(document.visibilityState==='visible')void refresh()}
  document.addEventListener('visibilitychange',visible);window.addEventListener('focus',visible)
  return()=>{active.current=false;sequence.current++;request.current=null;document.removeEventListener('visibilitychange',visible);window.removeEventListener('focus',visible)}
 },[refresh,auth.validationRevision])
 const handleError=useCallback((error:unknown)=>{
  if(active.current&&latest.current===key&&owner&&error instanceof ApiError&&error.code==='DEMO_ACCOUNT_PROTECTED'){
   sequence.current++;request.current=null
   setState({key,value:{userId:owner,changesAllowed:false,reason:'DEMO_ACCOUNT_PROTECTED'},loading:false,error:false})
  }
 },[key,owner])
 const current=state.key===key?state:null
 return {allowed:!!current?.value?.changesAllowed&&!current.error,protectedAccount:current?.value?.changesAllowed===false,
  loading:!current||current.loading,error:!!current?.error,refresh,handleError}
}
export type AccountPolicyState=ReturnType<typeof useAccountPolicy>
