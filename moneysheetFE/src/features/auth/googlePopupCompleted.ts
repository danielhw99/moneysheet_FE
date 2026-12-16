import type {GoogleApi} from './googleApi'
export async function googlePopupCompleted(api:GoogleApi,purpose:'login'|'link'|'reauth',userId?:string){
 const status=await api.status()
 if(purpose==='login')return status.status==='signup_required'||status.status==='link_required'||!!(await api.session?.())
 if(purpose==='reauth')return status.status==='reauthenticated'
 if(status.status==='error')return false
 const methods=await api.methods()
 return methods.googleLinked&&(!userId||methods.userId===userId)
}
