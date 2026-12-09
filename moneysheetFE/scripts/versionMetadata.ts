import type { Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { version } from '../package.json'

// A public fingerprint, never a Git credential or environment value.
export function sourceBuildId(root = fileURLToPath(new URL('../', import.meta.url))): string {
 const hash=createHash('sha256')
 const visit=(relative:string)=>{
  const path=root+'/'+relative
  if(!existsSync(path))return
  const entries=readdirSync(path,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))
  for(const entry of entries){
   const name=relative+'/'+entry.name
   if(entry.isSymbolicLink() || /\.(test|spec)\./.test(name) || entry.name==='__snapshots__' || entry.name==='test')continue
   if(entry.isDirectory())visit(name)
   else if(entry.isFile()){hash.update(name+'\0');hash.update(readFileSync(root+'/'+name));hash.update('\0')}
  }
 }
 for(const dir of ['src','public','scripts'])visit(dir)
 for(const file of ['package.json','pnpm-lock.yaml','vite.config.ts','index.html','admin.html','../CHANGELOG.md']){
  if(existsSync(root+'/'+file)){hash.update(file+'\0');hash.update(readFileSync(root+'/'+file));hash.update('\0')}
 }
 return hash.digest('hex')
}

export function versionMetadata(flavor?:string): Plugin {
 const sourceId=sourceBuildId()
 const buildId=flavor?createHash('sha256').update(sourceId+'\0'+flavor).digest('hex'):sourceId
 const source=JSON.stringify({version,buildId})+'\n'
 return {
  name:'moneysheet-version-metadata',
  config(){return {define:{__APP_BUILD_ID__:JSON.stringify(buildId)}}},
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
