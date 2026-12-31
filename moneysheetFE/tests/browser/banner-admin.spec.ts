import { expect, test, type Page } from '@playwright/test'
const identity={userId:'1',nickname:'관리자',permissions:['banners:read','banners:write'],imageFormats:['image/jpeg','image/png'],maxUploadBytes:5242880,maxImageDimension:8192,maxImagePixels:24000000,normalizedMaxDimension:2048,maxNormalizedBytes:2097152,allowedExternalHosts:['example.com']}
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFZsAAAAASUVORK5CYII=','base64')
const hash='a'.repeat(64)
const draft={id:'1',version:1,title:'시험 배너',description:'소개',imageAlt:'시험 이미지',kind:'announcement',placements:['home','daily'],displayOrder:0,startsAt:null,endsAt:null,target:{type:'install'},enabled:false,status:'draft',image:{id:'1',url:'/api/v1/admin/banners/1/image',mime:'image/png',byteLength:68,width:1,height:1,checksum:hash},createdAt:'2026-12-09T00:00:00Z',updatedAt:'2026-12-09T00:00:00Z'}
async function routes(page:Page,{uncertain=false,denied=false,demoManagement=false,resetFailure=false,baselineSaved=true}={}) {
 let demo={userId:'7',email:'demo@example.com',changesAllowed:false,revision:1,baselineSaved}
 let saved=false,row={...draft,image:uncertain?null:draft.image},creates=0;const keys:string[]=[],paths:string[]=[]
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname;paths.push(path)
  const send=(value:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)})
  if(path==='/api/v1/admin/me')return denied?send({code:'FORBIDDEN',message:'권한 없음'},403):send({...identity,permissions:demoManagement?[...identity.permissions,'demo:manage']:identity.permissions})
  if(path==='/api/v1/admin/demo-account'){
   if(request.method()==='PUT'){const body=request.postDataJSON();expect(body.expectedUserId).toBe(demo.userId);expect(body.revision).toBe(demo.revision);demo={...demo,changesAllowed:body.changesAllowed,revision:demo.revision+1}}
   return send(demo)
  }
  if(path==='/api/v1/admin/demo-account/baseline'){demo={...demo,revision:demo.revision+1,baselineSaved:true};return send(demo)}
  if(path==='/api/v1/admin/demo-account/restore'){
   const body=request.postDataJSON()
   expect(body).toEqual({expectedUserId:demo.userId,revision:demo.revision})
   expect(request.headers()['x-csrf-token']).toBe('browser-test')
   if(resetFailure)return route.abort('connectionfailed')
   demo={...demo,revision:demo.revision+1}
   return send(demo)
  }
  if(path==='/api/v1/auth/csrf')return send({token:'browser-test',headerName:'X-CSRF-TOKEN'})
  if(path.endsWith('/image'))return route.fulfill({status:200,contentType:'image/png',body:image})
  if(path==='/api/v1/admin/banners'&&request.method()==='GET')return send({items:saved?[row]:[],nextCursor:null})
  if(path==='/api/v1/admin/banners'&&request.method()==='POST'){
   expect(request.headers()['x-csrf-token']).toBe('browser-test');keys.push(request.headers()['idempotency-key'])
   expect(request.postData()).toContain('application/json');if(request.postData()?.includes('https://example.com/new'))expect(request.postData()).toContain('#123456');saved=true;creates++
   if(uncertain&&creates===1)return route.abort('connectionfailed')
   return send(row,201)
  }
  if(path.endsWith('/visibility')){const body=request.postDataJSON();expect(body.version).toBe(row.version);row={...row,enabled:body.enabled,version:row.version+1,status:body.enabled?'live':'disabled'};return send(row)}
  if(path.endsWith('/changes'))return send({items:[{id:'1',action:'disabled',version:row.version,snapshot:JSON.stringify(row),createdAt:row.updatedAt}],nextCursor:null})
  if(path==='/api/v1/admin/banners/1'&&request.method()==='DELETE'){expect(url.searchParams.get('version')).toBe(String(row.version));saved=false;return route.fulfill({status:204})}
  if(path==='/api/v1/admin/banners/1')return send(row)
  return send({code:'NOT_FOUND',message:'없음'},404)
 })
 return {keys,paths}
}
test('administrator home keeps management navigation readable on a small screen',async({page})=>{
 const state=await routes(page)
 await page.setViewportSize({width:320,height:700})
 await page.goto('/admin.html')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await expect(page.getByRole('heading',{name:'관리자 페이지'})).toBeVisible()
  await expect(page.getByRole('button',{name:/^시연 계정 관리/})).toBeDisabled()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:`test-results/admin-home-${theme}.png`})
 }
 expect(state.paths.some(path=>path.includes('/admin/banners'))).toBe(false)
 await page.getByRole('button',{name:/^배너 관리/}).tap()
 await expect(page.getByRole('button',{name:'배너 등록'})).toBeVisible()
 await page.getByRole('button',{name:'관리자 홈으로'}).tap()
 await expect(page.getByRole('heading',{name:'관리자 페이지'})).toBeFocused()
})
test('authorized administrator opens demo management from home',async({page})=>{
 await routes(page,{demoManagement:true})
 await page.goto('/admin.html')
 const menu=page.getByRole('button',{name:/^시연 계정 관리/})
 await expect(menu).toBeEnabled()
 await menu.tap()
 await expect(page.getByRole('heading',{name:'시연 계정 관리'})).toBeFocused()
 await page.getByRole('button',{name:'관리자 홈으로'}).tap()
 await expect(menu).toBeEnabled()
})
test('demo settings saves both directions and fits mobile themes',async({page})=>{
 await routes(page,{demoManagement:true})
 await page.setViewportSize({width:320,height:700})
 await page.goto('/admin.html')
 await page.getByRole('button',{name:/^시연 계정 관리/}).tap()
 const toggle=page.getByRole('switch',{name:'계정 변경 허용'})
 await expect(toggle).not.toBeChecked()
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await expect(page.getByText('demo@example.com')).toBeVisible()
  await expect(toggle).toHaveCSS('width','46px')
  await expect(toggle).toHaveCSS('height','28px')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:`test-results/admin-demo-settings-${theme}.png`})
  await toggle.tap();await expect(toggle).toBeChecked()
  await expect(toggle).toHaveCSS('background-position','100% 50%')
  await page.screenshot({path:`test-results/admin-demo-settings-${theme}-on.png`})
  await toggle.tap();await expect(toggle).not.toBeChecked()
  await expect(toggle).toHaveCSS('background-position','0% 50%')
 }
 await toggle.tap();await expect(toggle).toBeChecked()
 await expect(page.getByText('설정을 저장했어요.')).toBeVisible()
 await toggle.tap();await expect(toggle).not.toBeChecked()
 await page.getByRole('button',{name:'관리자 홈으로'}).tap()
 await page.getByRole('button',{name:/^시연 계정 관리/}).tap()
 await expect(toggle).not.toBeChecked()
})
test('demo reset confirms the target, cancels safely and preserves the OFF policy',async({page})=>{
 const state=await routes(page,{demoManagement:true})
 await page.setViewportSize({width:320,height:700})
 await page.goto('/admin.html')
 await page.getByRole('button',{name:/^시연 계정 관리/}).tap()
 const open=page.getByRole('button',{name:'기준 상태로 복원',exact:true})
 await open.tap()
 const dialog=page.getByRole('dialog',{name:'기준 상태로 복원할까요?'})
 await expect(dialog).toContainText('demo@example.com')
 await expect(dialog).toContainText('전체 관리 월')
 await expect(dialog).toContainText('카테고리·결제수단은 기준 상태로 교체됩니다.')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  const box=(await dialog.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(320)
  await page.screenshot({path:`test-results/admin-demo-reset-${theme}.png`})
 }
 await dialog.getByRole('button',{name:'취소',exact:true}).tap()
 expect(state.paths.filter(path=>path.endsWith('/restore'))).toHaveLength(0)
 await expect(open).toBeFocused()
 await open.tap();await dialog.getByRole('button',{name:'복원',exact:true}).tap()
 await expect(dialog).not.toBeVisible()
 await expect(page.getByText(/시연 데이터를 기준 상태로 복원했어요/)).toBeVisible()
 expect(state.paths.filter(path=>path.endsWith('/restore'))).toHaveLength(1)
 await expect(page.getByRole('switch')).not.toBeChecked()
 await expect(open).toBeFocused()
})
test('uncertain reset offers reread instead of repeating the destructive request',async({page})=>{
 const state=await routes(page,{demoManagement:true,resetFailure:true})
 await page.goto('/admin.html')
 await page.getByRole('button',{name:/^시연 계정 관리/}).tap()
 await page.getByRole('button',{name:'기준 상태로 복원',exact:true}).tap()
 await page.getByRole('dialog').getByRole('button',{name:'복원',exact:true}).tap()
 await expect(page.getByRole('alert')).toContainText('복원 결과를 확인하지 못했어요.')
 await expect(page.getByRole('switch')).toHaveCount(0)
 const retry=page.getByRole('button',{name:'다시 조회'})
 await expect(retry).toBeFocused()
 await retry.tap()
 await expect(page.getByRole('switch')).not.toBeChecked()
 expect(state.paths.filter(path=>path.endsWith('/restore'))).toHaveLength(1)
})
test('administrator drafts, previews, publishes, stops, inspects history and deletes on mobile',async({page})=>{
 const state=await routes(page);await page.goto('/admin.html');await page.getByRole('button',{name:/^배너 관리/}).tap()
 await page.getByRole('button',{name:'배너 등록',exact:true}).tap()
 await page.getByLabel('제목',{exact:true}).fill('시험 배너');await page.getByLabel('이미지 설명',{exact:true}).fill('시험 이미지')
 await page.getByLabel('이미지 선택',{exact:true}).setInputFiles({name:'banner.png',mimeType:'image/png',buffer:image})
 await expect(page.getByRole('region',{name:'홈 미리보기'})).toBeVisible()
 await expect(page.getByRole('region',{name:'Daily 미리보기'})).toBeVisible()
 for(const label of ['홈 미리보기','Daily 미리보기'])await expect(page.getByRole('region',{name:label}).locator('.remote-banner-copy strong')).toHaveText('시험 배너')
 await page.getByRole('radio',{name:'차콜 배경'}).check()
 await expect(page.getByRole('region',{name:'홈 미리보기'}).locator('.remote-banner-creative')).toHaveCSS('background-color','rgb(37, 37, 37)')
 await page.getByLabel('직접 배경색 선택').fill('#123456')
 await expect(page.getByRole('region',{name:'홈 미리보기'}).locator('.remote-banner-copy strong')).toHaveCSS('color','rgb(255, 255, 255)')
 await page.getByRole('combobox',{name:'클릭 동작',exact:true}).tap()
 await page.getByRole('option',{name:'링크 열기',exact:true}).tap()
 await page.getByLabel('이동 링크').fill('https://example.com/new')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(value=>{document.documentElement.dataset.theme=value;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true)
 }
 await page.getByRole('button',{name:'게시하기',exact:true}).tap()
 await page.getByRole('dialog').getByRole('button',{name:'게시하기',exact:true}).tap()
 await expect(page.getByText('노출 중',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'중단',exact:true}).tap();await page.getByRole('dialog').getByRole('button',{name:'중단',exact:true}).tap()
 await expect(page.getByText('비활성',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'변경 이력',exact:true}).tap();await expect(page.getByRole('heading',{name:'시험 배너 · 변경 이력'})).toBeVisible()
 await page.getByRole('button',{name:'뒤로가기'}).tap();await page.getByRole('button',{name:'삭제',exact:true}).tap();await page.getByRole('dialog').getByRole('button',{name:'삭제',exact:true}).tap()
 await expect(page.getByText('등록된 배너가 없어요.')).toBeVisible()
 expect(state.paths).not.toContain('/api/v1/auth/session');expect(state.paths.some(path=>path.includes('/months/'))).toBe(false)
})
test('uncertain creation retries the same UUID and preserves the form',async({page})=>{
 const state=await routes(page,{uncertain:true});await page.goto('/admin.html');await page.getByRole('button',{name:/^배너 관리/}).tap();await page.getByRole('button',{name:'배너 등록',exact:true}).tap()
 await page.getByLabel('제목',{exact:true}).fill('시험 배너');await page.getByLabel('이미지 설명',{exact:true}).fill('소개')
 await page.getByRole('button',{name:'초안 저장',exact:true}).tap();await expect(page.getByRole('button',{name:'저장 결과 확인'})).toBeVisible()
 await expect(page.getByLabel('제목',{exact:true})).toHaveValue('시험 배너');await expect(page.getByLabel('제목',{exact:true})).toBeDisabled()
 await page.getByRole('button',{name:'저장 결과 확인'}).tap();await expect(page.getByText('초안을 저장했어요.')).toBeVisible()
 expect(state.keys).toHaveLength(2);expect(state.keys[0]).toBe(state.keys[1])
})
test('denied users cannot see administrator actions',async({page})=>{
 await routes(page,{denied:true});await page.goto('/admin.html')
 await expect(page.getByText(/관리자 권한을 확인할 수 없어요/)).toBeVisible();await expect(page.getByRole('button',{name:'배너 등록',exact:true})).toHaveCount(0)
})
test('public API banners navigate safely and failure hides only the banner without static fallback',async({page})=>{
 let available=true
 await page.route('**/api/v1/banners?*',route=>route.fulfill({status:available?200:503,contentType:'application/json',body:JSON.stringify(available?{items:[{id:'1',title:'서버 소식',description:'소개',imageAlt:'서버 이미지',kind:'announcement',imageUrl:'/api/v1/banners/1/image',imageVersion:hash,target:{type:'screen',screen:'displaySettings'}}],nextChangeAt:null}:{code:'INTERNAL_ERROR',message:'실패'})}))
 await page.route('**/api/v1/banners/1/image?*',route=>route.fulfill({status:200,contentType:'image/png',body:image}))
 await page.goto('/tests/browser/banner-public.html');await expect(page.getByRole('button',{name:'서버 소식',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'서버 소식',exact:true}).tap();await expect(page.getByRole('heading',{name:'화면 설정'})).toBeVisible()
 available=false;await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await expect(page.getByRole('region',{name:'머니시트 소식'})).toHaveCount(0);await expect(page.getByRole('heading',{name:'화면 설정'})).toBeVisible()
 await expect(page.getByText('레트로 모드 출시')).toHaveCount(0)
})

test('saving a baseline enables restore after an explicit confirmation',async({page})=>{
 const state=await routes(page,{demoManagement:true,baselineSaved:false})
 await page.goto('/admin.html')
 await page.getByRole('button',{name:/^시연 계정 관리/}).tap()
 await expect(page.getByRole('button',{name:'기준 상태로 복원',exact:true})).toBeDisabled()
 await page.getByRole('button',{name:'현재 상태 저장',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'현재 상태를 저장할까요?'})
 await expect(dialog).toContainText('기존 기준 상태')
 await dialog.getByRole('button',{name:'취소',exact:true}).tap()
 expect(state.paths.filter(path=>path.endsWith('/baseline'))).toHaveLength(0)
 await page.getByRole('button',{name:'현재 상태 저장',exact:true}).tap()
 await dialog.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByText('현재 시연 데이터를 기준 상태로 저장했어요.')).toBeVisible()
 await expect(page.getByRole('button',{name:'기준 상태로 복원',exact:true})).toBeEnabled()
 expect(state.paths.filter(path=>path.endsWith('/baseline'))).toHaveLength(1)
})
