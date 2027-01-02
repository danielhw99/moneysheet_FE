const fs = require('node:fs')
const path = require('node:path')
const { gzipSync } = require('node:zlib')

// Static imports are fetched with the entry. Dynamic imports are measured separately.
const directory = path.resolve(__dirname, '..', process.argv[2] || 'dist')
const manifest = JSON.parse(fs.readFileSync(path.join(directory, '.vite/manifest.json'), 'utf8'))
const seen = new Set()
function visit(key) {
 if (seen.has(key)) return
 seen.add(key)
 for (const imported of manifest[key].imports || []) visit(imported)
}
for (const [key, chunk] of Object.entries(manifest)) if (chunk.isEntry) visit(key)
function measure(file) {
 const bytes = fs.readFileSync(path.join(directory, file))
 return { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length }
}
const initialFiles = new Set([...seen].map(key => manifest[key].file))
const files = [...new Set(Object.values(manifest).map(chunk => chunk.file))].filter(file => file.endsWith('.js')).sort()
const chunks = files.map(file => ({ ...measure(file), initial: initialFiles.has(file) }))
const initial = chunks.filter(chunk => chunk.initial)
console.log(JSON.stringify({
 initialJavaScript: { bytes: initial.reduce((sum, chunk) => sum + chunk.bytes, 0), gzipBytes: initial.reduce((sum, chunk) => sum + chunk.gzipBytes, 0) },
 chunks,
}, null, 2))
