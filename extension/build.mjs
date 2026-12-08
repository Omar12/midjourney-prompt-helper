// Builds the Firefox extension into extension/dist (load dist/manifest.json via about:debugging).
// Usage: npm run ext:build   |   npm run ext:zip  (also writes extension/mj-prompt-helper.zip)
import { build } from 'esbuild'
import { cpSync, rmSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(here, 'dist')

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

await build({
  entryPoints: {
    background: path.join(here, 'src/background.ts'),
    content: path.join(here, 'src/content.ts'),
    options: path.join(here, 'src/options.ts'),
  },
  outdir: out,
  bundle: true,
  format: 'iife',
  target: 'firefox128',
  minify: false, // readable output for AMO review and easy debugging
  legalComments: 'none',
  alias: { '@': path.join(here, '../src') },
  logLevel: 'info',
})

cpSync(path.join(here, 'static'), out, { recursive: true })

if (process.argv.includes('--zip')) {
  const zip = path.join(here, 'mj-prompt-helper.zip')
  rmSync(zip, { force: true })
  execFileSync('zip', ['-qr', zip, '.'], { cwd: out })
  console.log(`wrote ${path.relative(process.cwd(), zip)}`)
}
