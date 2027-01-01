const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
assert.ok(fs.existsSync(path.join(root,'dist/index.html')),'Public app build missing')
assert.ok(!fs.existsSync(path.join(root,'dist/admin.html')),'Administrator HTML leaked into public build')
assert.ok(fs.existsSync(path.join(root,'dist-admin/admin.html')),'Administrator build missing')
function javascript(directory){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?javascript(path.join(directory,entry.name)):entry.name.endsWith('.js')?[fs.readFileSync(path.join(directory,entry.name),'utf8')]:[]).join('\n')}
const publicCode=javascript(path.join(root,'dist'))
// Public release notes can name administration features; only executable entry/API markers indicate leakage.
for(const marker of ['/admin/me','/admin/demo-account','/admin/banners','관리자 로그인'])assert.ok(!publicCode.includes(marker),'Administrator code leaked into public build')
assert.ok(javascript(path.join(root,'dist-admin')).includes('/admin/me'),'Administrator entry is not connected')
for(const file of ['google-auth-preview.html','src/features/auth/AuthScreen.tsx'])assert.ok(!fs.existsSync(path.join(root,'dist',file)),'Obsolete authentication preview leaked into public build')
console.log('PASS: public and administrator build entries are separated')
