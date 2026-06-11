const { copyFileSync, existsSync, mkdirSync } = require('fs')
const { join } = require('path')

const src = join(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
const destDir = join(__dirname, '..', 'out', 'main')
const dest = join(destDir, 'sql-wasm.wasm')

if (existsSync(src)) {
  mkdirSync(destDir, { recursive: true })
  copyFileSync(src, dest)
  console.log('Copied sql-wasm.wasm to out/main/')
} else {
  console.warn('sql-wasm.wasm not found, skip copy')
}
