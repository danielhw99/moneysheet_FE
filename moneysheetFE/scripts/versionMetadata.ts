import type { Plugin } from 'vite'
import { version } from '../package.json'

// A public static asset served by the same FE image as index.html.
export function versionMetadata(): Plugin {
 const source=JSON.stringify({version})+'\n'
 return {
  name:'moneysheet-version-metadata',
  generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source})},
  configureServer(server){
   server.middlewares.use(`${server.config.base}version.json`,(_request,response)=>{
    response.setHeader('Content-Type','application/json; charset=utf-8')
    response.setHeader('Cache-Control','no-store')
    response.end(source)
   })
  },
 }
}
