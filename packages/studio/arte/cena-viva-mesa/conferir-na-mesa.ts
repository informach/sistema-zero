/**
 * Fotografa os personagens prontos na mesa 3D de verdade (o documento do jogo, num Chromium).
 *
 *   bun packages/studio/arte/cena-viva-mesa/conferir-na-mesa.ts <pasta de saída>
 *
 * Três cenas: todos parados, todos com uma carinha e o jogo do curso 7 (o gato anda até a estrela
 * e pula). O Bun monta os documentos e o Node abre o navegador (`fotografar.mjs`): no Windows, o
 * Chromium aberto pelo Bun trava.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderProjectToPreviewDocAsync } from '../../src/preview/renderProject'

const out = resolve(process.argv[2] ?? 'output/mesa-3d')
mkdirSync(out, { recursive: true })
const base = JSON.parse(
  readFileSync(
    resolve(
      import.meta.dirname,
      '../../../../docs/aulas-interativas/faisca/criacao-de-jogos/meu-jogo-na-mesa-3d/meu-jogo-na-mesa-3d.szproject.json',
    ),
    'utf8',
  ),
)
const TODOS = [
  'gato',
  'estrela',
  'peixe',
  'lampada',
  'sapo',
  'cachorro',
  'passaro',
  'robo',
  'foguete',
]
const CARAS = ['feliz', 'triste', 'bravo', 'surpreso']
type Roteiro = { quando: string; quem: string; faz: string }
const elenco = TODOS.map((id, i) => ({
  quem: id,
  coluna: i % 5,
  linha: Math.floor(i / 5) * 2 + (i % 2),
}))
const jogo = [
  { quem: 'gato', coluna: 0, linha: 1 },
  { quem: 'estrela', coluna: 3, linha: 1 },
]
const CENAS: {
  nome: string
  elenco: typeof jogo
  roteiros: Roteiro[]
  fotos: number[]
  inicio?: string
}[] = [
  { nome: 'parados', elenco, roteiros: [], fotos: [900] },
  {
    nome: 'carinhas',
    elenco,
    roteiros: TODOS.map((quem, i) => ({
      quando: 'comecar',
      quem,
      faz: `eu.cara("${CARAS[i % 4]}"); eu.desenho(2);`,
    })),
    fotos: [1500],
  },
  {
    nome: 'jogo',
    elenco: jogo,
    roteiros: [
      {
        quando: 'comecar',
        quem: 'gato',
        faz: 'eu.andar("direita", 3); eu.pular(); eu.cara("feliz");',
      },
    ],
    fotos: [250, 550, 1000, 1500, 2000, 2200, 2400, 2600, 3400],
  },
]
const lista = await Promise.all(
  CENAS.map(async (cena) => {
    const js = `SZCenaViva.cena({
  palco: "3d",
  inicio: "pronta:${cena.inicio ?? 'floresta'}",
  elenco: [${cena.elenco.map((a) => `{ quem: "pronta:${a.quem}", coluna: ${a.coluna}, linha: ${a.linha} }`).join(', ')}],
  roteiros: [${cena.roteiros.map((r) => `{ quando: "${r.quando}", quem: "pronta:${r.quem}", com: [], fazer: function (eu) { ${r.faz} } }`).join(', ')}],
});`
    const project = structuredClone(base)
    project.files['script.js'] = js
    const html = `${out}/${cena.nome}.html`
    writeFileSync(html, await renderProjectToPreviewDocAsync(project))
    return { nome: cena.nome, html, fotos: cena.fotos }
  }),
)
writeFileSync(`${out}/cenas.json`, JSON.stringify(lista))
const { status } = spawnSync('node', [resolve(import.meta.dirname, 'fotografar.mjs'), out], {
  stdio: 'inherit',
  timeout: 80_000,
})
process.exit(status ?? 1)
