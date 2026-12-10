// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { createServer } from 'vite'
import type { AddressInfo } from 'node:net'
import { publicLegalPages, renderLegalDocument, renderDeletionPage } from '../../../scripts/publicLegalPages'
import { legalDocuments } from './legalDocuments'

it('renders the same legal text without authentication, scripts or external fonts',()=>{
 const html=renderLegalDocument('privacy')
 expect(html).toContain('<html lang="ko">');expect(html).toContain(legalDocuments.privacy.sections[0].body)
 expect(html).toContain('개인정보처리방침');expect(html).not.toMatch(/<script|fonts\.googleapis|fonts\.gstatic/)
 expect(renderLegalDocument('terms')).toContain(legalDocuments.terms.sections[0].body)
})
it('provides an external deletion request route without collecting passwords or pretending to delete automatically',()=>{
 const html=renderDeletionPage()
 expect(html).toContain('MoneySheet');expect(html).toContain('mailto:moneysheet.site@gmail.com?')
 expect(html).toContain('계정 및 데이터 삭제 요청');expect(html).toContain('비밀번호');expect(html).toContain('본인 확인')
 expect(html).not.toMatch(/<form|<script/)
})
it('emits public documents as static HTML files in production',()=>{
 const plugin=publicLegalPages(),emitFile=vi.fn()
 ;(plugin.generateBundle as Function).call({emitFile})
 expect(emitFile.mock.calls.map(([entry])=>entry.fileName)).toEqual(['privacy/index.html','terms/index.html','account-deletion/index.html'])
 for(const [entry] of emitFile.mock.calls)expect(entry.source).toContain('<!doctype html>')
})
it.each(['/','/preview/'])('serves public documents over HTTP below base %s',async base=>{
 const server=await createServer({configFile:false,base,plugins:[publicLegalPages()],server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
 try {
  await server.listen();const port=(server.httpServer!.address() as AddressInfo).port
  for(const page of ['privacy','terms','account-deletion'])for(const suffix of ['','/','/index.html']){
   const response=await fetch(`http://127.0.0.1:${port}${base}${page}${suffix}?source=store`)
   expect(response.status).toBe(200);expect(response.headers.get('content-type')).toContain('text/html')
   expect(response.headers.get('cache-control')).toBe('no-cache');expect(response.headers.get('x-content-type-options')).toBe('nosniff');const html=await response.text();expect(html).toContain('<h1>');expect(html).not.toContain('<script');expect(html).toContain(page==='privacy'?'개인정보처리방침':page==='terms'?'이용약관':'계정 및 데이터 삭제 요청')
  }
 }finally{await server.close()}
})


it.each([['/','/'],['/preview/','/preview/'],['./','/mounted/'],['','/mounted/']])('resolves public document links with base %s', (base,prefix)=>{
 const documents=[['privacy',renderLegalDocument('privacy',base)],['terms',renderLegalDocument('terms',base)],['account-deletion',renderDeletionPage(base)]]
 for(const [name,html] of documents)for(const suffix of ['/','/index.html']){
  const location='https://moneysheet.invalid'+prefix+name+suffix
  const links=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]).filter(href=>!href.startsWith('mailto:'))
  expect(links.length).toBeGreaterThanOrEqual(3)
  expect(links.map(href=>new URL(href,location).pathname)).toEqual([
   prefix,prefix+'privacy/',prefix+'terms/',prefix+'account-deletion/',...(name==='account-deletion'?[prefix+'privacy/']:[])
  ])
 }
})
