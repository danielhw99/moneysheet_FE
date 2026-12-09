import { createHttpClient, type HttpClient } from '../api/httpClient'
import { createAuthApi } from '../features/auth/authApi'
import { bannerId, parseAdminIdentity, parseBannerChange, parseBannerDetail, parseBannerPage, type BannerInput } from '../features/banners/model'

export function createBannerAdminApi(client:HttpClient=createHttpClient()) {
 const auth=createAuthApi(client)
 const me=async()=>parseAdminIdentity(await client.get('/admin/me',{notifyUnauthorized:false}))
 const multipart=(data:BannerInput|BannerInput&{version:number;enabled:boolean},file:File|null)=>{
  const body=new FormData();body.append('data',new Blob([JSON.stringify(data)],{type:'application/json'}));if(file)body.append('file',file);return body
 }
 return {
  me,
  async login(email:string,password:string){await auth.login({email,password,rememberMe:false});return me()},
  logout:()=>auth.logout(),
  onUnauthorized:client.onUnauthorized,
  async list(cursor:string|null=null,includeArchived=false){return parseBannerPage(await client.get(`/admin/banners?limit=20&includeArchived=${includeArchived}${cursor?`&cursor=${bannerId(cursor)}`:''}`),parseBannerDetail)},
  async read(id:string){return parseBannerDetail(await client.get(`/admin/banners/${bannerId(id)}`))},
  async create(input:BannerInput,file:File|null,key:string){return parseBannerDetail(await client.post('/admin/banners',multipart(input,file),{idempotencyKey:key}))},
  async save(id:string,version:number,enabled:boolean,input:BannerInput,file:File|null){return parseBannerDetail(await client.put(`/admin/banners/${bannerId(id)}`,multipart({...input,version,enabled},file)))},
  async visibility(id:string,version:number,enabled:boolean){return parseBannerDetail(await client.patch(`/admin/banners/${bannerId(id)}/visibility`,{version,enabled}))},
  async remove(id:string,version:number){await client.delete(`/admin/banners/${bannerId(id)}?version=${version}`)},
  async changes(id:string,cursor:string|null=null){return parseBannerPage(await client.get(`/admin/banners/${bannerId(id)}/changes?limit=20${cursor?`&cursor=${bannerId(cursor)}`:''}`),parseBannerChange)},
 }
}
export type BannerAdminApi=ReturnType<typeof createBannerAdminApi>
