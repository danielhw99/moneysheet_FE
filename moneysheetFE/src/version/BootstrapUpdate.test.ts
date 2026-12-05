import { readFileSync } from 'node:fs'
import { afterEach, expect, it } from 'vitest'
const script=readFileSync('public/update-init.js','utf8')
afterEach(()=>{sessionStorage.clear();document.getElementById('app-update-bootstrap')?.remove()})
it('bridges a requested update before the application bundle mounts',()=>{
 sessionStorage.setItem('moneysheet.pendingUpdate',JSON.stringify({version:'1.6.0',startedAt:Date.now()}))
 new Function(script)()
 expect(document.getElementById('app-update-bootstrap')).toHaveTextContent('업데이트 중입니다')
 expect(document.getElementById('app-update-bootstrap')).toHaveTextContent('1.6.0')
 const html=readFileSync('index.html','utf8'),bootstrap=html.indexOf('src="/update-init.js"'),main=html.indexOf('src="/src/main.tsx"')
 expect(bootstrap).toBeGreaterThan(-1);expect(main).toBeGreaterThan(-1);expect(bootstrap).toBeLessThan(main)
})
it('ignores expired, future and malformed targets without blocking normal startup',()=>{
 for(const value of ['bad','{}',JSON.stringify({version:'<script>',startedAt:Date.now()}),JSON.stringify({version:'1.6.0',startedAt:Date.now()-600001}),JSON.stringify({version:'1.6.0',startedAt:Date.now()+60000})]){
  sessionStorage.setItem('moneysheet.pendingUpdate',value);new Function(script)()
  expect(document.getElementById('app-update-bootstrap')).toBeNull()
 }
})
