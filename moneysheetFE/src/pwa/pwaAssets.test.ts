// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it, vi } from 'vitest'
import { runInNewContext } from 'node:vm'

const root = fileURLToPath(new URL('../../', import.meta.url))

it('uses the new mascot for browser and installation entry points',()=>{
 const html=readFileSync(root+'/index.html','utf8')
 expect(html).toContain('href="/icons/moneysheet-icon-v1.svg"')
 expect(html).toContain('href="/icons/moneysheet-apple-180-v1.png"')
 const manifest=JSON.parse(readFileSync(root+'/public/manifest.webmanifest','utf8'))
 expect(manifest.icons).toHaveLength(3)
 for(const icon of manifest.icons){
  expect(icon.src).toContain('/icons/moneysheet-')
  const bytes=readFileSync(root+'/public'+icon.src)
  const size=Number(icon.sizes.split('x')[0])
  expect(bytes.readUInt32BE(16)).toBe(size)
  expect(bytes.readUInt32BE(20)).toBe(size)
 }
 expect(manifest.icons.find((icon:{purpose:string})=>icon.purpose==='maskable')).toBeDefined()
})

it('provides a same-origin standalone manifest and installable PNG icons', () => {
 const manifest = JSON.parse(readFileSync(`${root}/public/manifest.webmanifest`, 'utf8'))
 expect(manifest).toMatchObject({ id: '/', name: 'MoneySheet', short_name: 'MoneySheet', start_url: '/', scope: '/', display: 'standalone' })
 expect(manifest.prefer_related_applications).not.toBe(true)
 for (const size of [192, 512]) {
  const icon = manifest.icons.find((item: { sizes: string }) => item.sizes === `${size}x${size}`)
  expect(icon.type).toBe('image/png')
  expect(icon.src).toMatch(/^\/icons\/[^/]+\.png$/)
  const bytes = readFileSync(`${root}/public${icon.src}`)
  expect(bytes.subarray(1, 4).toString()).toBe('PNG')
  expect(bytes.readUInt32BE(16)).toBe(size)
  expect(bytes.readUInt32BE(20)).toBe(size)
 }
})
it('links the manifest and iPhone icon in the HTML shell', () => {
 const html = readFileSync(`${root}/index.html`, 'utf8')
 expect(html).toContain('rel="manifest" href="/manifest.webmanifest"')
 expect(html).toContain('name="theme-color"')
 expect(html).toContain('rel="apple-touch-icon"')
 const icon = readFileSync(`${root}/public/icons/moneysheet-apple-180-v1.png`)
 expect(icon.readUInt32BE(16)).toBe(180)
 expect(icon.readUInt32BE(20)).toBe(180)
})

it('requests a fixed mobile viewport without changing the safe area contract', () => {
 const html = readFileSync(`${root}/index.html`, 'utf8')
 const viewport = html.match(/name="viewport" content="([^"]+)"/)?.[1]
 expect(viewport).toContain('initial-scale=1.0')
 expect(viewport).toContain('maximum-scale=1.0')
 expect(viewport).toContain('user-scalable=no')
 expect(viewport).toContain('viewport-fit=cover')
})

it('captures a browser install event before the application bundle and clears installed events',()=>{
 const html=readFileSync(`${root}/index.html`,'utf8')
 const bootstrap=html.indexOf('src="/install-init.js"'),bundle=html.indexOf('src="/src/main.tsx"')
 expect(bootstrap).toBeGreaterThanOrEqual(0);expect(bundle).toBeGreaterThan(bootstrap)
 const listeners=new Map<string,(event:unknown)=>void>()
 const target={addEventListener:(name:string,handler:(event:unknown)=>void)=>listeners.set(name,handler),__moneysheetInstall:undefined as {event:unknown}|undefined}
 runInNewContext(readFileSync(`${root}/public/install-init.js`,'utf8'),{window:target})
 const event={prompt:vi.fn(),preventDefault:vi.fn()}
 listeners.get('beforeinstallprompt')!(event)
 expect(event.preventDefault).toHaveBeenCalledOnce();expect(event.prompt).not.toHaveBeenCalled()
 expect(target.__moneysheetInstall?.event).toBe(event)
 listeners.get('appinstalled')!({})
 expect(target.__moneysheetInstall?.event).toBeNull()
})
