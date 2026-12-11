const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const resolve = createRequire(path.join(root, 'package.json'));
const queue = ['react', 'react-dom', 'vite', 'tailwindcss'];
const rows = [], seen = new Set();
while (queue.length) {
  const name = queue.shift();
  if (seen.has(name)) continue;
  seen.add(name);
  const manifest = resolve.resolve(name + '/package.json');
  const folder = path.dirname(manifest), pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const files = fs.readdirSync(folder).filter(file => /^(license|copying|notice)(\.|$)/i.test(file)).sort();
  if (!files.length) throw new Error('Missing license text: ' + name);
  rows.push({ name, version: pkg.version, license: pkg.license, text: files.map(file => fs.readFileSync(path.join(folder, file), 'utf8')).join('\n\n') });
  // The production React dependency graph; Vite's license includes its bundled notices.
  if (['react', 'react-dom', 'scheduler'].includes(name)) {
    const local = createRequire(manifest);
    for (const dep of Object.keys(pkg.dependencies || {})) {
      if (dep !== 'scheduler') throw new Error('Review new runtime dependency: ' + dep);
      const depManifest = local.resolve(dep + '/package.json');
      const depPkg = JSON.parse(fs.readFileSync(depManifest, 'utf8'));
      const depFolder = path.dirname(depManifest);
      const licenses = fs.readdirSync(depFolder).filter(file => /^(license|copying|notice)(\.|$)/i.test(file)).sort();
      if (!licenses.length) throw new Error('Missing license: ' + dep);
      if (!seen.has(dep)) { seen.add(dep); rows.push({name:dep,version:depPkg.version,license:depPkg.license,text:licenses.map(file=>fs.readFileSync(path.join(depFolder,file),'utf8')).join('\n\n')}); }
    }
  }
}
const runtime = Object.keys(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).dependencies || {});
if (runtime.some(name => !['react','react-dom'].includes(name))) throw new Error('Review new production dependencies before generating notices');
rows.push({name:'Galmuri11',version:'source 71e1cacf1437a11220307120e63e30bc275312d4',license:'OFL-1.1',text:fs.readFileSync(path.join(root,'public/fonts/galmuri/OFL.txt'),'utf8').replace(/\r\n/g,'\n')});
const fontRoot=path.join(root,'public/fonts/google');
const fontSources=JSON.parse(fs.readFileSync(path.join(fontRoot,'sources.json'),'utf8'));
for(const font of fontSources.licenses){
 const text=fs.readFileSync(path.join(fontRoot,font.file),'utf8');
 const digest=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(fontRoot,font.file))).digest('hex');
 if(digest!==font.sha256 || !text.includes('SIL OPEN FONT LICENSE'))throw new Error('Font license mismatch: '+font.family);
 rows.push({name:font.family,version:'CSS sha256:'+fontSources.cssSha256,license:'OFL-1.1',text});
}
rows.sort((a,b)=>a.name.localeCompare(b.name,'en'));
const output = path.join(root,'src/features/legal/opensource.generated.json');
const content = JSON.stringify(rows,null,2) + '\n';
if (process.argv.includes('--check')) {
 if (!fs.existsSync(output) || fs.readFileSync(output,'utf8').replace(/\r\n/g, '\n') !== content) throw new Error('License notices out of date: run pnpm legal:generate');
} else fs.writeFileSync(output,content);
console.log('License notices verified: ' + rows.map(row=>row.name+'@'+row.version).join(', '));
