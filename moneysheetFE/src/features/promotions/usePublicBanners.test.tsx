import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usePublicBanners } from './usePublicBanners'
import type { Placement, PublicBanners } from '../banners/model'
function Fixture({placement='home',api}:{placement?:Placement;api:{list:(p:Placement)=>Promise<PublicBanners>}}){const rows=usePublicBanners(placement,true,api);return <output>{rows.map(row=>row.title).join(',')||'배너 없음'}</output>}
const row={id:'1',title:'서버 소식',description:'',imageAlt:'소식',kind:'announcement' as const,imageUrl:'/api/v1/banners/1/image',imageVersion:'a'.repeat(64),target:{type:'install' as const}}
afterEach(()=>vi.useRealTimers())
it('hides only banners on a read failure and retries on focus',async()=>{
 const api={list:vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({items:[row],nextChangeAt:null})}
 render(<Fixture api={api}/>);await waitFor(()=>expect(api.list).toHaveBeenCalledTimes(1))
 expect(screen.getByText('배너 없음')).toBeInTheDocument()
 act(()=>window.dispatchEvent(new Event('focus')))
 expect(await screen.findByText('서버 소식')).toBeInTheDocument()
})
it('does not apply a delayed response from another placement',async()=>{
 let finish!:(value:PublicBanners)=>void
 const api={list:vi.fn((p:Placement)=>p==='home'?new Promise<PublicBanners>(resolve=>{finish=resolve}):Promise.resolve({items:[],nextChangeAt:null}))}
 const view=render(<Fixture api={api}/>);view.rerender(<Fixture api={api} placement="daily"/>);
 await act(async()=>finish({items:[row],nextChangeAt:null}))
 expect(screen.getByText('배너 없음')).toBeInTheDocument()
})
it('clears banners at a schedule boundary before waiting for the refreshed response',async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-09T00:00:00Z'))
 let finish!:(value:PublicBanners)=>void
 const api={list:vi.fn().mockResolvedValueOnce({items:[row],nextChangeAt:'2026-12-09T00:00:01Z'}).mockImplementation(()=>new Promise<PublicBanners>(resolve=>{finish=resolve}))}
 await act(async()=>{render(<Fixture api={api}/>);await Promise.resolve()})
 expect(screen.getByText('서버 소식')).toBeInTheDocument()
 await act(async()=>{vi.advanceTimersByTime(1000)})
 expect(screen.getByText('배너 없음')).toBeInTheDocument()
 await act(async()=>finish({items:[],nextChangeAt:null}))
})
