import { expect, it, vi } from 'vitest'
import { createHttpClient } from '../api/httpClient'
import { parsePublicBanners } from '../features/banners/model'
import { createBannerAdminApi } from './bannerAdminApi'

const hash='a'.repeat(64)
const input={title:'레트로',description:'소개',imageAlt:'배너',kind:'announcement' as const,placements:['home' as const],displayOrder:0,startsAt:null,endsAt:null,target:{type:'install' as const}}
const row={...input,id:'1',version:1,enabled:false,status:'draft',image:null,createdAt:'2026-12-09T00:00:00Z',updatedAt:'2026-12-09T00:00:00Z'}
it('parses only safe public image paths and structured destinations',()=>{
 const banner={id:'1',title:'소식',description:'',imageAlt:'소개',kind:'announcement',imageUrl:'/api/v1/banners/1/image',imageVersion:hash,target:{type:'screen',screen:'displaySettings'}}
 expect(parsePublicBanners({items:[banner],nextChangeAt:null}).items).toHaveLength(1)
 for(const changed of [{imageUrl:'https://outside.example/image'},{target:{type:'external',url:'javascript:alert(1)'}},{imageVersion:'bad'}])
  expect(()=>parsePublicBanners({items:[{...banner,...changed}],nextChangeAt:null})).toThrow()
})
it('creates multipart with CSRF and a stable request key; never restores administrator sessions',async()=>{
 const calls:{path:string;init?:RequestInit}[]=[]
 const fetcher=vi.fn(async(path:RequestInfo|URL,init?:RequestInit)=>{
  calls.push({path:String(path),init})
  return new Response(JSON.stringify(String(path).endsWith('/csrf')?{token:'test',headerName:'X-CSRF-TOKEN'}:row),{status:200,headers:{'Content-Type':'application/json'}})
 })
 const api=createBannerAdminApi(createHttpClient({fetcher}))
 const file=new File(['test'],'banner.png',{type:'image/png'})
 await api.create(input,file,'12345678-1234-4234-8234-123456789abc')
 const request=calls.at(-1)!
 expect(request.path).toBe('/api/v1/admin/banners')
 expect(request.init?.body).toBeInstanceOf(FormData)
 expect((request.init!.body as FormData).get('file')).toBe(file)
 expect((request.init!.body as FormData).get('data')).toBeInstanceOf(Blob)
 const headers=new Headers(request.init?.headers)
 expect(headers.get('X-CSRF-TOKEN')).toBe('test')
 expect(headers.get('Idempotency-Key')).toBe('12345678-1234-4234-8234-123456789abc')
 expect(headers.has('Content-Type')).toBe(false)
 expect(calls.some(call=>call.path.endsWith('/auth/session'))).toBe(false)
})
it('deletes with the expected version and rejects malformed response cursors',async()=>{
 const fetcher=vi.fn(async(path:RequestInfo|URL)=>String(path).endsWith('/csrf')
  ?new Response(JSON.stringify({token:'test',headerName:'X-CSRF-TOKEN'}))
  :String(path).includes('?version=')?new Response(null,{status:204}):new Response(JSON.stringify({items:[row],nextCursor:'outside'})))
 const api=createBannerAdminApi(createHttpClient({fetcher}))
 await api.remove('1',3)
 expect(fetcher).toHaveBeenCalledWith('/api/v1/admin/banners/1?version=3',expect.objectContaining({method:'DELETE'}))
 await expect(api.list()).rejects.toThrow()
})
