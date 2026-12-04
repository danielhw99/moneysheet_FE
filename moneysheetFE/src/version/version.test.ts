import { describe, expect, it, vi, afterEach } from 'vitest'
import { compareVersions, parseVersion, loadLatestVersion } from './version'
afterEach(()=>vi.unstubAllGlobals())
describe('release version comparison',()=>{
 it('compares numeric components and rejects non-release metadata',()=>{
  expect(compareVersions('1.10.0','1.9.9')).toBe(1)
  expect(compareVersions('1.3.0','1.3.0')).toBe(0)
  expect(compareVersions('1.2.9','1.3.0')).toBe(-1)
  for(const value of ['v1.2.3','1.2','1.2.3-beta','01.2.3','1.2.3.4',null,{},'1.2.3\n'])expect(()=>parseVersion(value)).toThrow()
 })
 it('loads uncached public metadata from the app base',async()=>{
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({version:'1.4.0'})))
  vi.stubGlobal('fetch',fetcher)
  const controller=new AbortController()
  expect(await loadLatestVersion(controller.signal)).toBe('1.4.0')
  expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/version.json?'),expect.objectContaining({cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal}))
 })
 it.each([new Response('',{status:503}),new Response('<html>app</html>'),new Response('{"version":"invalid"}')])('rejects failed/invalid metadata instead of claiming up to date',async response=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response))
  await expect(loadLatestVersion(new AbortController().signal)).rejects.toThrow()
 })
})
