// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { createServer } from 'vite'
import type { AddressInfo } from 'node:net'
import { version } from '../../package.json'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { versionMetadata, sourceBuildId } from '../../scripts/versionMetadata'

it('emits the public version for production',()=>{
 const plugin=versionMetadata(),emitFile=vi.fn()
 ;(plugin.generateBundle as Function).call({emitFile})
 const asset=emitFile.mock.calls[0][0]
 expect(asset.fileName).toBe('version.json')
 expect(JSON.parse(asset.source)).toEqual({version,buildId:expect.stringMatching(/^[a-f0-9]{64}$/)})
})
it.each(['/','/preview/'])('registers no-store development metadata below base %s',base=>{
 const use=vi.fn(),plugin=versionMetadata()
 ;(plugin.configureServer as Function)({config:{base},middlewares:{use}})
 expect(use).toHaveBeenCalledWith(base+'version.json',expect.any(Function))
 const handler=use.mock.calls[0][1],res={setHeader:vi.fn(),end:vi.fn()}
 handler({},res)
 expect(res.setHeader).toHaveBeenCalledWith('Cache-Control','no-store')
 expect(JSON.parse(res.end.mock.calls[0][0])).toEqual({version,buildId:expect.stringMatching(/^[a-f0-9]{64}$/)})
})
it.each(['/','/preview/'])('serves JSON over HTTP at the client path for base %s',async base=>{
 const server=await createServer({configFile:false,base,plugins:[versionMetadata()],server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
 try {
  await server.listen()
  const port=(server.httpServer!.address() as AddressInfo).port
  const response=await fetch(`http://127.0.0.1:${port}${base}version.json?check=regression`)
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toContain('application/json')
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({version,buildId:expect.stringMatching(/^[a-f0-9]{64}$/)})
 } finally {await server.close()}
})

it('changes the build fingerprint for release-note edits and keeps identical inputs stable',()=>{
 const temporary=mkdtempSync(join(tmpdir(),'moneysheet-build-id-'))
 const root=join(temporary,'app'),changelog=join(temporary,'CHANGELOG.md')
 try {
  mkdirSync(root);writeFileSync(join(root,'package.json'),'{}');writeFileSync(changelog,'## 1.6.0\nOriginal notes\n')
  const before=sourceBuildId(root)
  expect(sourceBuildId(root)).toBe(before)
  writeFileSync(changelog,'## 1.6.0\nChanged notes\n')
  expect(sourceBuildId(root)).not.toBe(before)
  const changed=sourceBuildId(root)
  expect(sourceBuildId(root)).toBe(changed)
 } finally {rmSync(temporary,{recursive:true,force:true})}
})
