const fs = require('node:fs')
const path = require('node:path')

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
function checkGuideAssets(root) {
  const directory = path.join(root, 'src/assets/guides')
  const files = fs.readdirSync(directory).filter(name => name.endsWith('.png')).map(name => path.join(directory, name))
  files.push(path.join(root, 'public/guides/usage-guide-location.png'))
  if (files.length < 2) throw new Error('Guide screenshots are missing.')
  for (const file of files) {
    const data = fs.readFileSync(file)
    if (data.subarray(0, 64).toString().startsWith('version https://git-lfs.github.com/spec/v1')) {
      throw new Error(`Guide image is an unresolved Git LFS pointer: ${path.relative(root, file)}`)
    }
    if (data.length < 24 || !data.subarray(0, 8).equals(pngSignature) || data.toString('ascii', 12, 16) !== 'IHDR'
        || data.readUInt32BE(16) === 0 || data.readUInt32BE(20) === 0) {
      throw new Error(`Guide image is not a PNG with dimensions: ${path.relative(root, file)}`)
    }
  }
  return files.length
}
module.exports = { checkGuideAssets }
if (require.main === module) {
  console.log(`Guide assets verified: ${checkGuideAssets(path.resolve(__dirname, '..'))} PNG files`)
}
