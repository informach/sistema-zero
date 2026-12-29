import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const common = resolve(import.meta.dir, '..'),
  root = resolve(common, '../../..'),
  workspace = resolve(root, 'packages/member-shell')
const result = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'previa-representacao.tsx')],
  outdir: resolve(common, 'experiencias'),
  naming: 'representacao.js',
  target: 'browser',
  minify: true,
  plugins: [
    {
      name: 'react-do-workspace',
      setup(build) {
        build.onResolve({ filter: /^react(?:\/.*)?$|^react-dom(?:\/.*)?$/ }, (args) => ({
          path: Bun.resolveSync(args.path, workspace),
        }))
      },
    },
  ],
})
if (!result.success) {
  console.error(result.logs)
  process.exit(1)
}
await writeFile(
  resolve(common, 'experiencias/representacao.html'),
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Representar com peças · Sistema Zero</title><style>@font-face{font-family:Nunito;src:url('../assets/fontes/Nunito.woff2')}body{background:#fafbf7;color:#20334b;font:18px/1.5 Nunito,sans-serif;margin:0}main{max-width:1000px;padding:24px;margin:auto}header{display:flex;gap:20px;align-items:center}header img{width:85px}h1{margin:0}button,summary{min-height:48px;font:inherit;cursor:pointer}button{background:white;color:#20334b;border:1px solid #cbd8df;border-radius:14px;padding:10px 15px;margin:4px;display:inline-flex;gap:8px;align-items:center}button:disabled{opacity:.45}button:focus-visible,summary:focus-visible,textarea:focus-visible{outline:3px solid #1b5cf3;outline-offset:3px}details{background:white;border:1px solid #ccd9dd;border-radius:24px;padding:20px;margin:22px 0}details>div{display:flex;flex-direction:column;gap:15px}svg[role=group]{width:100%;display:block;touch-action:pan-x}.overflow-x-auto{overflow-x:auto}.size-8{width:32px!important;height:32px!important}g[role=button]{touch-action:none}button svg{width:20px;height:20px}textarea{display:block;width:100%;box-sizing:border-box;min-height:130px;font:inherit;padding:15px;border:1px solid #ccd9dd;border-radius:16px}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}@media(max-width:500px){main{padding:16px}details{padding:14px}}</style><div id="root"></div><script type="module" src="./representacao.js"></script></html>`,
)
console.log(JSON.stringify({ success: true, artefatos: result.outputs.length }))
