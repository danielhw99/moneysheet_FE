// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import notices from './opensource.generated.json'

it('ships real WOFF2 files and matching licenses for every locally referenced font subset',()=>{
 const root=resolve('public/fonts/google')
 const manifest=JSON.parse(readFileSync(resolve(root,'sources.json'),'utf8'))
 const css=readFileSync(resolve('src/fonts/self-hosted.css'),'utf8').replace(/\r\n/g,'\n')
 expect(createHash('sha256').update(css).digest('hex')).toBe(manifest.cssSha256)
 expect(css).not.toMatch(/https?:\/\//)
 const paths=[...css.matchAll(/url\(['"]?(\/fonts\/google\/[^)'"\s]+)['"]?\)/g)].map(match=>match[1])
 expect(paths.length).toBeGreaterThan(0)
 expect(new Set(paths)).toEqual(new Set(manifest.files.map((file:{file:string})=>'/fonts/google/'+file.file)))
 for(const file of manifest.files){
  const bytes=readFileSync(resolve(root,file.file))
  expect(bytes.subarray(0,4).toString()).toBe('wOF2')
  expect(bytes.length).toBe(file.bytes)
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(file.sha256)
 }
 for(const font of manifest.licenses){
  const bytes=readFileSync(resolve(root,font.file))
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(font.sha256)
  expect(notices.find(item=>item.name===font.family)?.text).toBe(bytes.toString('utf8'))
 }
 const entry=readFileSync(resolve('src/index.css'),'utf8')
 expect(entry).toContain("@import './fonts/self-hosted.css'")
 expect(entry).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
})
