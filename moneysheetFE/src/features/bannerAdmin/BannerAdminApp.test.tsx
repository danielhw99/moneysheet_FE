import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/httpClient'
import { mockDialog } from '../../test/mockDialog'
import type { BannerAdminApi } from '../../data/bannerAdminApi'
import BannerAdminApp from './BannerAdminApp'
mockDialog()
const identity={userId:'1',nickname:'관리자',permissions:['banners:read','banners:write'],imageFormats:['image/jpeg','image/png'],maxUploadBytes:5242880,maxImageDimension:8192,maxImagePixels:24000000,normalizedMaxDimension:2048,maxNormalizedBytes:2097152,allowedExternalHosts:[]}
const row={id:'1',version:1,title:'새 배너',description:'',imageAlt:'소개',kind:'announcement' as const,placements:['home' as const],displayOrder:0,startsAt:null,endsAt:null,target:{type:'install' as const},enabled:false,status:'draft' as const,image:null,createdAt:'2026-12-09T00:00:00Z',updatedAt:'2026-12-09T00:00:00Z'}
function api(){return {me:vi.fn().mockResolvedValue(identity),list:vi.fn().mockResolvedValue({items:[],nextCursor:null}),login:vi.fn().mockResolvedValue(identity),logout:vi.fn().mockResolvedValue(undefined),onUnauthorized:vi.fn(()=>()=>{}),create:vi.fn(),save:vi.fn(),read:vi.fn(),remove:vi.fn(),visibility:vi.fn(),changes:vi.fn()} satisfies BannerAdminApi}
it('requires direct login and never renders administrator data for denied users',async()=>{
 const backend=api();backend.me.mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','로그인 필요'))
 render(<BannerAdminApp api={backend}/>);
 expect(await screen.findByRole('button',{name:'관리자 로그인'})).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'배너 등록'})).not.toBeInTheDocument()
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:'operator@example.invalid'}})
 fireEvent.change(screen.getByLabelText('비밀번호'),{target:{value:'Banner-test-123!'}})
 fireEvent.click(screen.getByRole('button',{name:'관리자 로그인'}))
 expect(await screen.findByRole('button',{name:'배너 등록'})).toBeInTheDocument()
 expect(backend.login).toHaveBeenCalledWith('operator@example.invalid','Banner-test-123!')
})
it('keeps uncertain creation input and retries the same request key',async()=>{
 const backend=api();backend.create.mockRejectedValueOnce(new ApiError(0,'NETWORK','응답 없음')).mockResolvedValueOnce(row)
 render(<BannerAdminApp api={backend}/>)
 fireEvent.click(await screen.findByRole('button',{name:'배너 등록'}))
 fireEvent.change(await screen.findByLabelText('제목'),{target:{value:'새 배너'}})
 fireEvent.change(screen.getByLabelText('이미지 설명'),{target:{value:'소개'}})
 fireEvent.click(screen.getByRole('button',{name:'초안 저장'}))
 expect(await screen.findByRole('button',{name:'저장 결과 확인'})).toBeInTheDocument()
 expect(screen.getByLabelText('제목')).toHaveValue('새 배너')
 expect(screen.getByLabelText('제목')).toBeDisabled()
 fireEvent.click(screen.getByRole('button',{name:'저장 결과 확인'}))
 await waitFor(()=>expect(backend.create).toHaveBeenCalledTimes(2))
 expect(backend.create.mock.calls[0][2]).toBe(backend.create.mock.calls[1][2])
 expect(await screen.findByText('초안을 저장했어요.')).toBeInTheDocument()
})
it('clears protected content when access is revoked during a list request',async()=>{
 const backend=api();backend.list.mockRejectedValue(new ApiError(403,'FORBIDDEN','권한 없음'))
 render(<BannerAdminApp api={backend}/>)
 expect(await screen.findByText(/관리자 권한을 확인할 수 없어요/)).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'배너 등록'})).not.toBeInTheDocument()
})
it('keeps the form on CSRF failure so the refreshed token can be retried',async()=>{
 const backend=api();backend.create.mockRejectedValue(new ApiError(403,'CSRF_INVALID','요청 인증을 다시 확인해 주세요.'))
 render(<BannerAdminApp api={backend}/>);fireEvent.click(await screen.findByRole('button',{name:'배너 등록'}))
 fireEvent.change(await screen.findByLabelText('제목'),{target:{value:'유지할 제목'}})
 fireEvent.change(screen.getByLabelText('이미지 설명'),{target:{value:'소개'}})
 fireEvent.click(screen.getByRole('button',{name:'초안 저장'}))
 expect(await screen.findByText('요청 인증을 다시 확인해 주세요.')).toBeInTheDocument()
 expect(screen.getByLabelText('제목')).toHaveValue('유지할 제목')
 expect(screen.queryByRole('button',{name:'관리자 로그인'})).not.toBeInTheDocument()
})
it('keeps unsaved form data when a focus session check has a network failure',async()=>{
 const backend=api();render(<BannerAdminApp api={backend}/>);fireEvent.click(await screen.findByRole('button',{name:'배너 등록'}))
 fireEvent.change(await screen.findByLabelText('제목'),{target:{value:'아직 작성 중'}})
 backend.me.mockRejectedValue(new ApiError(0,'NETWORK','다시 연결해 주세요.'))
 fireEvent(window,new Event('focus'))
 expect(await screen.findByText('다시 연결해 주세요.')).toBeInTheDocument()
 expect(screen.getByLabelText('제목')).toHaveValue('아직 작성 중')
})
it('preserves conflicting edits while showing the latest server detail separately',async()=>{
 const backend=api();backend.list.mockResolvedValue({items:[row],nextCursor:null});backend.read.mockResolvedValue(row)
 backend.save.mockRejectedValue(new ApiError(409,'CONFLICT','변경 충돌'))
 render(<BannerAdminApp api={backend}/>);fireEvent.click(await screen.findByRole('button',{name:'편집·미리보기'}))
 const title=await screen.findByLabelText('제목');fireEvent.change(title,{target:{value:'미저장 수정'}})
 fireEvent.click(screen.getByRole('button',{name:'초안 저장'}))
 expect(await screen.findByRole('button',{name:'최신 상세 확인'})).toBeInTheDocument();expect(title).toHaveValue('미저장 수정')
 backend.read.mockResolvedValue({...row,version:2,title:'다른 관리자 수정'})
 fireEvent.click(screen.getByRole('button',{name:'최신 상세 확인'}))
 expect(await screen.findByText(/서버 버전 2/)).toBeInTheDocument();expect(title).toHaveValue('미저장 수정')
 expect(screen.getByRole('button',{name:'초안 저장'})).toBeDisabled()
})

it('previews preset and custom colors and saves an approved announcement link',async()=>{
 const backend=api();backend.me.mockResolvedValue({...identity,allowedExternalHosts:['moneysheet.site']});backend.create.mockResolvedValue(row)
 render(<BannerAdminApp api={backend}/>);fireEvent.click(await screen.findByRole('button',{name:'배너 등록'}))
 fireEvent.change(await screen.findByLabelText('제목'),{target:{value:'새 배너'}})
 fireEvent.change(screen.getByLabelText('이미지 설명'),{target:{value:'소개'}})
 fireEvent.click(screen.getByRole('radio',{name:'차콜 배경'}))
 const preview=screen.getByRole('region',{name:'홈 미리보기'}).querySelector('.remote-banner-creative')!
 expect(preview).toHaveStyle({'--banner-background':'#252525','--banner-foreground':'#ffffff'})
 fireEvent.change(screen.getByLabelText('직접 배경색 선택'),{target:{value:'#123456'}})
 expect(preview).toHaveStyle({'--banner-background':'#123456'})
 fireEvent.click(screen.getByRole('combobox',{name:'클릭 동작'}));fireEvent.click(within(screen.getByRole('listbox')).getByRole('option',{name:'링크 열기'}))
 fireEvent.change(screen.getByLabelText('이동 링크'),{target:{value:'https://moneysheet.site/privacy/'}})
 fireEvent.click(screen.getByRole('button',{name:'초안 저장'}))
 await waitFor(()=>expect(backend.create).toHaveBeenCalledWith(expect.objectContaining({backgroundColor:'#123456',kind:'announcement',target:{type:'external',url:'https://moneysheet.site/privacy/'}}),null,expect.any(String)))
})
