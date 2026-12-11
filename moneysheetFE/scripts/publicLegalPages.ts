import type { Plugin } from 'vite'
import { legalDocuments } from '../src/features/legal/legalDocuments'

import { LEGAL_CONTACT_EMAIL as email, publicLegalPath } from '../src/features/legal/publicLegalLinks'
const documentBase=(base:string)=>base===''||base==='./'?'../':base
const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
function shell(title:string,body:string,base='/'){
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escape(title)} | MoneySheet</title><style>body{margin:0;background:#fafafa;color:#222;font:16px/1.8 system-ui,sans-serif}main{max-width:840px;margin:auto;padding:24px 20px 60px}h1{font-size:1.8rem}h2{font-size:1.15rem;margin-top:32px}p{white-space:pre-line;overflow-wrap:anywhere}a{color:#165d3e}nav{display:flex;flex-wrap:wrap;gap:16px;border-bottom:1px solid #ddd;padding-bottom:16px}.request{display:inline-block;padding:12px 16px;border:2px solid currentColor;border-radius:8px}a:focus-visible{outline:3px solid #165d3e;outline-offset:4px}</style></head><body><main><nav aria-label="MoneySheet 공개 안내"><a href="${escape(documentBase(base))}">MoneySheet 홈</a><a href="${escape(publicLegalPath('privacy',documentBase(base)))}">개인정보처리방침</a><a href="${escape(publicLegalPath('terms',documentBase(base)))}">이용약관</a><a href="${escape(publicLegalPath('account-deletion',documentBase(base)))}">계정 및 데이터 삭제</a></nav><h1>${escape(title)}</h1>${body}<footer><p>MoneySheet 문의: <a href="mailto:${email}">${email}</a></p></footer></main></body></html>`
}
export function renderLegalDocument(kind:'privacy'|'terms',base='/'){
 const document=legalDocuments[kind]
 return shell(document.title,`<p>시행일: ${escape(document.effectiveDate)}</p>`+document.sections.map(section=>`<section><h2>${escape(section.title)}</h2><p>${escape(section.body)}</p></section>`).join(''),base)
}
export function renderDeletionPage(base='/'){
 const subject=encodeURIComponent('[MoneySheet] 계정 및 데이터 삭제 요청')
 const body=encodeURIComponent('MoneySheet 계정 및 연결된 데이터 삭제를 요청합니다.\n등록 이메일 주소: \n비밀번호나 금융 기록은 적지 마세요.')
 return shell('MoneySheet 계정 및 데이터 삭제 요청',`<p>앱을 다시 설치하거나 로그인하지 않고도 아래 이메일로 계정 및 데이터 삭제를 요청할 수 있습니다.</p><p><a class="request" href="mailto:${email}?subject=${subject}&amp;body=${body}">계정 및 데이터 삭제 요청 이메일 보내기</a></p><p>메일 앱이 열리지 않으면 ${email}으로 제목을 “[MoneySheet] 계정 및 데이터 삭제 요청”으로 하여 보내 주세요. 등록한 이메일에서 요청하면 본인 확인에 도움이 됩니다. 비밀번호·인증 코드·신분증 사본·금융 기록은 보내지 마세요.</p><section><h2>본인 확인과 처리 안내</h2><p>다른 사람의 계정이 삭제되지 않도록 등록 이메일의 소유 여부 등 필요한 본인 확인 후 처리 결과를 안내합니다. 이메일을 보낸 즉시 자동 삭제되는 기능은 아닙니다. 등록 이메일을 사용할 수 없는 경우 같은 문의처로 연락해 주세요.</p></section><section><h2>삭제되는 정보</h2><p>탈퇴 시 운영 DB의 계정, 프로필 사진, 예산, 내역, 메모, 고정비 지급, 월 수입·그 외 지출, 카테고리, 결제수단 및 실제 잔액 기록을 삭제합니다. 기존 계정으로 로그인할 수 없게 됩니다.</p></section><section><h2>백업·로그와 별도 보관</h2><p>운영 DB 삭제와 백업·로그의 삭제 시점은 다릅니다. 실제 보관·파기 기준과 예외는 <a href="${escape(publicLegalPath('privacy',documentBase(base)))}">개인정보처리방침</a>에서 확인해 주세요. 요청 이메일은 본인 확인과 요청 처리에 필요한 범위에서 취급합니다.</p></section>`,base)
}
export function publicLegalPages():Plugin{
 let base='/'
 const pages=()=>new Map([['privacy',renderLegalDocument('privacy',base)],['terms',renderLegalDocument('terms',base)],['account-deletion',renderDeletionPage(base)]])
 return {name:'moneysheet-public-legal-pages',configResolved(config){base=config.base},
  generateBundle(){for(const [name,source] of pages())this.emitFile({type:'asset',fileName:name+'/index.html',source})},
  configureServer(server){base=server.config.base;const documents=pages();server.middlewares.use((request,response,next)=>{
   const pathname=request.url?.split('?')[0]
   for(const [name,html] of documents)if(pathname===base+name||pathname===base+name+'/'||pathname===base+name+'/index.html'){
    response.setHeader('Content-Type','text/html; charset=utf-8');response.setHeader('Cache-Control','no-cache');response.setHeader('X-Content-Type-Options','nosniff');response.end(html);return
   }
   next()
  })}
 }
}
