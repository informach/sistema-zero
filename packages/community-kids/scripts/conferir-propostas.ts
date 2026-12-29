/**
 * bun scripts/conferir-propostas.ts pasta-das-propostas
 * Cada subpasta (Faísca, Explorador, ...) contém canvas.json e as pranchas exportadas.
 * Lê o HTML como texto. Nem toda prancha declara variáveis (há estilos locais na Faísca).
 * A referência do teste do Chromium sai dos desenhos, sem importar a régua da aplicação.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CAPA_CRIAR, CORES, ESTADOS, FAIXAS, REGUA } from '../../ui/src/kids/regua'

const pasta = process.argv[2]
assert(pasta, 'Informe a pasta com as sete propostas descompactadas')
const pastas = [
  'Faísca',
  'Explorador',
  'Construtor',
  'Inventor',
  'Arquiteto',
  'Visionário',
  'Realizador',
]
const cores = [
  ...Object.entries(CORES).flatMap(([nome, [cor, degrau]]) => [
    [`cor-${nome}`, cor],
    [`cor-${nome}-degrau`, degrau],
  ]),
  ...Object.entries(ESTADOS),
]
const celular: Record<string, Record<string, number>> = {}
const contrato: Record<string, Record<string, number[]>> = {}
for (const [i, faixa] of FAIXAS.entries()) {
  const raiz = join(pasta, pastas[i] ?? faixa)
  const { artboards } = JSON.parse(readFileSync(join(raiz, 'canvas.json'), 'utf8')) as {
    artboards: { file: string }[]
  }
  const destaques: Record<string, number[]> = {}
  const alturas: Record<string, number> = {}
  const tablet: Record<string, number[]> = {}
  let comRegua = 0
  for (const { file } of artboards) {
    assert(/^[\w.-]+\.dc\.html$/.test(file), file)
    const html = readFileSync(join(raiz, file), 'utf8')
    // Na Faísca o fundo da chave desligada é uma cor em linha na janela de Apoios.
    if (file === 'Apoios.dc.html' && faixa === 'faisca') {
      assert(html.includes(`border-radius:99px;background:${ESTADOS['chave-desligada']}`), file)
    }
    const regras = html.match(/\[data-band="(\w+)"\]\{(--fx-toque:[^}]+)/)
    if (regras) {
      assert.equal(regras[1], faixa, file)
      const vars = html.match(/\.fx\{(--sz-action:[^}]+)/)?.[1]
      assert(vars, file)
      const valores = new Map(
        [...vars.split(';'), ...String(regras[2]).split(';')].map((v) => {
          const [k, valor] = v.split(':')
          return [k, valor] as const
        }),
      )
      for (const [nome, cor] of cores) {
        if (nome === 'chave-desligada' && !valores.has('--chave-desligada')) continue
        assert.equal(valores.get(`--${nome}`), cor, `${faixa}/${file}: ${nome}`)
      }
      for (const { variavel, valores: medidas } of Object.values(REGUA)) {
        if (valores.has(variavel))
          assert.equal(valores.get(variavel), `${medidas[i]}px`, `${faixa}/${file}: ${variavel}`)
      }
      comRegua++
    }
    const compacta = file.match(/^(Inicio|Aprender|Curso)TC\.dc\.html$/)
    if (compacta) {
      const lugar = String(compacta[1]).toLowerCase()
      const grade = html.match(
        /<section[^>]*grid-template-columns:minmax\(0,([.\d]+)fr\) minmax\(0,([.\d]+)fr\)[^>]*min-height:(\d+)px/,
      )
      const imagem = html.match(
        /<section[^>]*grid-template-columns:1fr;[^>]*><img [^>]*width:100%;height:(\d+)px/,
      )
      assert(grade && imagem, file)
      tablet[lugar] = [Number(grade[3]), Number(grade[1]), Number(grade[2])]
      alturas[lugar] = Number(imagem[1])
    }
    if (file === 'InicioC.dc.html' && faixa === 'faisca') {
      const imagem = html.match(/<section class="bl"[^>]*><img [^>]*width:100%;height:(\d+)px/)
      assert(imagem, file)
      alturas.inicio = Number(imagem[1])
    }
    if (file === 'Criar.dc.html') {
      const criar = html.match(
        /grid-template-columns:minmax\(0,1fr\) (\d+)px;overflow:hidden;min-height:(\d+)px/,
      )
      assert.deepEqual(
        CAPA_CRIAR[faixa],
        criar ? [Number(criar[2]), Number(criar[1])] : undefined,
        faixa,
      )
    }
    if (!/^(Inicio|Aprender|Curso)\.dc\.html$/.test(file)) continue
    const grade = html.match(/grid-template-columns:minmax\(0,([.\d]+)fr\) minmax\(0,([.\d]+)fr\)/)
    const altura = html.match(/min-height:([234]\d\d)px/)
    assert(grade && altura, file)
    destaques[file.split('.')[0]?.toLowerCase() ?? ''] = [
      Number(altura[1]),
      Number(grade[1]),
      Number(grade[2]),
    ]
  }
  assert.equal(Object.keys(destaques).length, 3)
  assert(comRegua > 0)
  console.log(`${faixa}: ${artboards.length} pranchas, ${comRegua} com régua e paleta comuns`)
  if (faixa !== 'faisca') assert.deepEqual(tablet, destaques, faixa)
  celular[faixa] = alturas
  contrato[faixa] = destaques
}
await Bun.write(
  new URL('../tests/design-system/capas.json', import.meta.url),
  `${JSON.stringify(contrato, null, 2).replace(/\[[\d.,\s]+\]/g, (lista) => lista.replace(/\s/g, '').replaceAll(',', ', '))}\n`,
)
await Bun.write(
  new URL('../tests/design-system/capas-celular.json', import.meta.url),
  `${JSON.stringify(celular, null, 2)}\n`,
)
