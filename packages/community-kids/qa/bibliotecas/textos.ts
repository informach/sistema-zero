import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { carregarAcervo } from './acervo'

/**
 * Tudo o que a criança lê e a resposta certa, por biblioteca: `bun qa/bibliotecas/textos.ts <pasta>`.
 * Sai um `.md` por biblioteca, com o conteúdo inteiro de cada rodada (enunciado, dados, dica,
 * retorno e gabarito), sem identificadores.
 */
const pasta = process.argv[2] ?? '.'
mkdirSync(pasta, { recursive: true })
const raiz = resolve(import.meta.dir, '../../../..')
const FORA = new Set([
  ...['version', 'provenance', 'speech', 'bounds', 'init', 'img', 'scenes', 'example', 'testLimit'],
  ...['mechanic', 'words', 'original', 'skill', 'source', 'id', 'icon'],
])
/** YAML bem enxuto: uma linha por campo simples, listas curtas na mesma linha. */
function escrever(valor: unknown, recuo: string): string {
  if (valor === null || valor === undefined || valor === '') return ''
  if (typeof valor !== 'object') return ` ${String(valor)}\n`
  const texto = JSON.stringify(valor)
  if (texto.length < 150) return ` ${texto.replaceAll('"', '')}\n`
  if (Array.isArray(valor))
    return `\n${valor.map((v) => `${recuo}-${escrever(v, `${recuo}  `)}`).join('')}`
  return `\n${Object.entries(valor)
    .filter(([k]) => !FORA.has(k))
    .map(([k, v]) => {
      const t = escrever(v, `${recuo}  `)
      return t ? `${recuo}${k}:${t}` : ''
    })
    .join('')}`
}

/** Finanças do Explorador ao Realizador: o texto da tela mora na cena, não no manifesto. */
function cenas(nome: string) {
  const [faixa, materia, nivel] = nome.split('/')
  if (materia !== 'financeira' || faixa === 'faisca') return null
  const base = faixa === 'explorador' ? 'vila' : faixa
  const arquivo =
    nivel === 'basico'
      ? `${base}-cenas`
      : faixa === 'explorador'
        ? `vila-${nivel}`
        : `${base}-${nivel}-cenas`
  const caminho = join(raiz, 'packages/core/src/activity-games', `${arquivo}.json`)
  return existsSync(caminho)
    ? (JSON.parse(readFileSync(caminho, 'utf8')) as (Record<string, unknown> & {
        rounds: Record<string, unknown>[]
      })[])
    : null
}
type Interacao = Record<string, never> & { kind: string; prompt: string; hints?: string[] }
function rodada(i: Interacao, cena: Record<string, unknown> = {}): string {
  const { kind, prompt, hints, config, solution, ...resto } = i as Record<string, any>
  const ditos = new Set(Object.values(cena))
  const linhas = ditos.has(prompt) ? [] : [`  pergunta: ${prompt}`]
  const { version: _versao, provenance: _origem, ...sobra } = resto
  if (kind === 'choice') {
    const retornos: Record<string, string> = solution.feedbackByChoiceId ?? {}
    for (const c of config.choices) {
      const certa = c.id === solution.answerId
      const retorno = retornos[c.id]
      const semExplicacao = retorno?.replace(solution.explanation, '').trim()
      const fala = semExplicacao ? `  → ${semExplicacao}` : ''
      if (c.id !== 'blank')
        linhas.push(`   ${certa ? '[CERTA]' : '-'} ${c.label ?? JSON.stringify(c)}${fala}`)
    }
    linhas.push(`  explicação: ${solution.explanation}`)
  } else {
    linhas.push(`  tipo: ${kind}`)
    const c = escrever(config, '    ')
    if (c) linhas.push(`  dados:${c}`.trimEnd())
    linhas.push(`  gabarito:${escrever(solution, '    ')}`.trimEnd())
  }
  const novas = (hints ?? []).filter((h: string) => !ditos.has(h))
  if (novas.length) linhas.push(`  dicas: ${novas.join(' | ')}`)
  const mais = Object.keys(sobra).length ? escrever(sobra, '    ') : ''
  if (mais.trim()) linhas.push(`  mais:${mais}`.trimEnd())
  return linhas.join('\n')
}

/**
 * Matemática do Construtor ao Realizador: 25 jogos num mapa, cada um com três rodadas e, em cada
 * rodada, um ou mais casos. A ficha é por habilidade; aqui a ordem é a do jogo. `mapas` traz os
 * dados que o próprio jogo carrega (dica e laboratório), lidos do navegador.
 */
function porJogo(b: (typeof bibliotecas)[number], mapas: string | undefined): string[] | null {
  const [faixa, materia, nivel] = b.nome.split('/')
  const caminho = join(
    raiz,
    `docs/aulas-interativas/${faixa}/bibliotecas/matematica-olimpica/mapa-${nivel}.json`,
  )
  if (materia !== 'matematica' || !existsSync(caminho)) return null
  const mapa = JSON.parse(readFileSync(caminho, 'utf8')) as {
    jogos: {
      numero: number
      titulo: string
      rodadas: { chave: string; etapa: number; caso: number }[][]
    }[]
  }
  const doJogo = mapas ? join(mapas, `${faixa}-${nivel}.json`) : ''
  const dados = existsSync(doJogo)
    ? (JSON.parse(readFileSync(doJogo, 'utf8')) as { data: unknown[] }).data
    : null
  const porChave = new Map(b.atividades.map((a) => [a.chave, a]))
  const ditas = new Set<string>()
  const linhas: string[] = []
  for (const g of mapa.jogos) {
    linhas.push(`\n## Jogo ${g.numero} · ${g.titulo}`)
    for (const [r, casos] of g.rodadas.entries())
      for (const { chave, etapa, caso } of casos) {
        const a = porChave.get(chave)
        const foto = `j${String(g.numero).padStart(2, '0')}-r${r + 1}-c${String(caso).padStart(3, '0')}`
        linhas.push(`### ${foto} · rodada ${r + 1} · ${chave}#${etapa}`)
        const passo = a?.publicacao.variants[0]?.steps[etapa - 1]
        if (!a || !passo) {
          linhas.push('  SEM FICHA')
          continue
        }
        if (!ditas.has(chave)) {
          ditas.add(chave)
          const p = a.publicacao as unknown as Record<string, any>
          linhas.push(`  habilidade: ${a.title}. ${p.description}`)
          const bncc = (p.curricularReferences ?? []).map((x: any) => x.code)
          if (bncc.length) linhas.push(`  bncc da ficha: ${[...new Set(bncc)].join(', ')}`)
        }
        const w = passo.workspace as unknown as { interaction?: Interacao }
        linhas.push(
          w.interaction
            ? rodada({ ...w.interaction, hints: [] } as unknown as Interacao)
            : `  tela:${escrever(passo.workspace, '    ')}`.trimEnd(),
        )
        const d = dados?.[caso]
        const extra = Array.isArray(d)
          ? { dica: d[3], extra: d[2], dados: d[5] }
          : d
            ? (({ hint, hints, lab, label, rubric, order }: any) => ({
                ...(hint || hints ? { dica: hint ?? hints } : {}),
                ...(lab ? { laboratorio: lab } : {}),
                ...(label ? { rotulo: label } : {}),
                ...(rubric ? { criterios: rubric } : {}),
                ...(order ? { ordem: order } : {}),
              }))(d)
            : null
        if (extra && Object.keys(extra).length)
          linhas.push(`  no jogo:${escrever(extra, '    ')}`.trimEnd())
      }
  }
  return linhas
}

const mapas = process.argv[3]
const { bibliotecas } = carregarAcervo()
for (const b of bibliotecas) {
  const linhas = [
    `# ${b.nome} · ${b.title}`,
    `Fonte: ${b.arquivos.map((a) => relative(raiz, a).replaceAll('\\', '/')).join(', ')}`,
  ]
  const jogos = porJogo(b, mapas)
  if (jogos) linhas.push(...jogos)
  const telas = cenas(b.nome)
  for (const [i, a] of jogos ? [] : b.atividades.entries()) {
    const p = a.publicacao as unknown as Record<string, any>
    linhas.push(
      `\n## Atividade ${i + 1} · ${a.title}`,
      `  chave: ${a.chave}`,
      `  objetivo: ${p.description}`,
      `  abertura: ${p.startingInstructions}`,
    )
    const bncc = (p.curricularReferences ?? []).map((r: any) => `${r.framework} ${r.code}`)
    if (bncc.length) linhas.push(`  referências: ${[...new Set(bncc)].join(', ')}`)
    const { rounds, ...jogo } = telas?.[i] ?? { rounds: [] }
    if (telas) linhas.push(`  jogo:${escrever(jogo, '    ')}`.trimEnd())
    for (const v of p.variants)
      for (const [r, s] of v.steps.entries()) {
        const { workspace } = s
        linhas.push(`### ${i + 1}.${r + 1} · ${s.title}`)
        const instrucoes = s.instructions ?? s.learnerDocument
        if (instrucoes) linhas.push(`  instruções:${escrever(instrucoes, '    ')}`.trimEnd())
        if (rounds[r])
          linhas.push(`  cena (o que a tela mostra):${escrever(rounds[r], '    ')}`.trimEnd())
        linhas.push(
          workspace?.interaction
            ? rodada(workspace.interaction as unknown as Interacao, rounds[r])
            : `  tela:${escrever(workspace, '    ')}`.trimEnd(),
        )
      }
  }
  const saida = `${linhas.join('\n').replace(/\n{3,}/g, '\n\n')}\n`
  writeFileSync(join(pasta, `${b.nome.replaceAll('/', '-')}.md`), saida)
  console.log(b.nome, Math.round(saida.length / 1024), 'KB')
}
