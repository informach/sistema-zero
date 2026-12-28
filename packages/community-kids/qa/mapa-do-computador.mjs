/**
 * A página solta do mapa com a ilha do computador, na mesma pasta da página do computador:
 * `bun qa/mapa-do-computador.mjs` (depois de `bun playground/computador.mjs` no member-shell, que
 * faz o CSS) e `node qa/mapa-do-computador-fotos.mjs <pasta> <largura>x<altura> "f=..&m=..&n=.." ...`
 */
import { resolve } from 'node:path'

const pacote = resolve(import.meta.dir, '..')
const saida = resolve(pacote, '../member-shell/.cache/computador')
const next = {
  link: `import {createElement as e,forwardRef} from 'react';
    export default forwardRef(({prefetch,onNavigate,replace,scroll,...p},ref)=>e('a',{...p,ref}))`,
  navigation: `export const useRouter=()=>({push(){},replace(){},prefetch(){},refresh(){}});
    export const usePathname=()=>'/';export const useSearchParams=()=>new URLSearchParams();
    export const redirect=()=>{};export const notFound=()=>{}`,
}
const build = await Bun.build({
  entrypoints: [resolve(pacote, 'qa/mapa-do-computador.tsx')],
  target: 'browser',
  outdir: saida,
  splitting: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'sem-next',
      setup(b) {
        b.onResolve({ filter: /^next\/(link|navigation)$/ }, ({ path }) => ({
          path: path.slice(5),
          namespace: 'next',
        }))
        b.onLoad({ filter: /.*/, namespace: 'next' }, ({ path }) => ({
          contents: next[path],
          loader: 'js',
          resolveDir: pacote,
        }))
      },
    },
  ],
})
if (!build.success) throw new AggregateError(build.logs, 'A página do mapa não montou')
const casca = await Bun.file(resolve(saida, 'index.html')).text()
await Bun.write(
  resolve(saida, 'mapa.html'),
  casca
    .replace('<script src="missoes.js"></script>', '')
    .replace('computador-entry.js', 'mapa-do-computador.js'),
)
console.log(resolve(saida, 'mapa.html'))
