/** Leva a arte que já existe no app (packages/ui/src/kids/computador) para as pranchas. bun gen/arte.tsx → gen/arte.json */
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createElement as h } from 'react'
import { HortaDoPc, MaoDoPc } from '../../../../packages/ui/src/kids/computador/arte-teclado'
import { Drink, Feira, Fruta, Moeda } from '../../../../packages/ui/src/kids/computador/oficina/arte'
const { renderToStaticMarkup } = createRequire(new URL('../../../../packages/member-shell/package.json', import.meta.url))('react-dom/server')
const r = (c: any, p: any = {}) => (renderToStaticMarkup(h(c, p)) as string).replace(/<(\w+)([^>]*?)\/>/g, '<$1$2></$1>')
const feira = (p: any) => r(Feira, { imagem: 'ZAPPY', ...p })
const arte: Record<string, string> = {
  horta: r(HortaDoPc), moeda: r(Moeda), copo: r(Drink),
  ...Object.fromEntries(['limão', 'maçã', 'banana', 'uva'].map((t) => [t, r(Fruta, { tipo: t, size: 100 })])),
  ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [[`esq${i}`, r(MaoDoPc, { active: i })], [`dir${i}`, r(MaoDoPc, { active: i, right: true })]]).flat() as [string, string][]),
  feirinha: feira({ faisca: true, order: ['uva', 'maçã', 'banana'] }), quitanda: feira({ faisca: true, limite: 3 }), quitanda5: feira({ faisca: true, limite: 5 }),
  feira1: feira({ faisca: true, order: ['maçã', 'maçã'] }), feira2: feira({ faisca: true, order: ['banana', 'uva'] }), quitanda4: feira({ faisca: true, limite: 4 }),
  sol: feira({ price: 3, day: 0 }), chuva: feira({ price: 3, day: 1 }), festa: feira({ price: 3, day: 2 }), solfim: feira({ price: 3, day: 0, sold: 10 }),
}
writeFileSync(new URL('arte.json', import.meta.url), JSON.stringify(arte))
for (const [k, v] of Object.entries(arte)) console.log(k, v.length, v.slice(0, 120))
