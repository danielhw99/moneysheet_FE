// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { version } from '../../package.json'
import { versionMetadata } from '../../scripts/versionMetadata'
it('emits the same public version for production and no-store development responses',()=>{
 const plugin=versionMetadata()
 const emitFile=vi.fn()
 ;(plugin.generateBundle as Function).call({emitFile})
 const asset=emitFile.mock.calls[0][0]
 expect(asset.fileName).toBe('version.json')
 expect(JSON.parse(asset.source)).toEqual({version})
 const use=vi.fn()
 ;(plugin.configureServer as Function)({middlewares:{use}})
 const handler=use.mock.calls[0][1], res={setHeader:vi.fn(),end:vi.fn()}
 handler({},res)
 expect(res.setHeader).toHaveBeenCalledWith('Cache-Control','no-store')
 expect(JSON.parse(res.end.mock.calls[0][0])).toEqual({version})
})
