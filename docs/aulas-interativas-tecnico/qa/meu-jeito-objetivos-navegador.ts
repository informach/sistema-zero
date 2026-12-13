/**
 * Roda os objetivos de jogo de "O Jogo do Meu Jeito" no executor de verdade (`studio-runtime`),
 * com o gabarito de cada parte e as mutações de `meu-jeito-navegador-casos.ts` (molde de
 * `poderes-objetivos-navegador.ts`, que é dos Poderes e fica como está).
 *
 *   bun docs/aulas-interativas-tecnico/qa/meu-jeito-objetivos-navegador.ts                 # tudo
 *   bun docs/aulas-interativas-tecnico/qa/meu-jeito-objetivos-navegador.ts 6 animar-nave [cenário]
 *
 * Cenário `correto` = o gabarito (todos passam, e mais a prova da caixa: a caixa medida do desenho
 * chegou ao jogo e a escolha de 75% marca a nave); cada mutação (no código ou no desenho, como o
 * desenho de um quadro só) derruba os objetivos `jogo` dela.
 * Os objetivos de blocos ficam com `meu-jeito-projeto.test.ts`.
 *
 * `--um-por-vez` roda um objetivo de cada vez; `--sonda=caminho [--passo=ms] [--antes=ms]` lê um
 * caminho oito vezes depois do Enter (para saber o que o executor consegue ler). Usa o Chromium de
 * `SZ_CHECK_CHROMIUM`.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import {
  isExecutionRule,
  isSectionExecutionRule,
  judgeExecutionObservation,
  type SectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import type { SectionProjectCheck } from '../../../packages/core/src/learning/section-progression'
import { instrumentCheckScript } from '../../../packages/studio/src/check/instrumentCheckScript'
import { assetMetaManifest } from '../../../packages/studio/src/core/projectAssets'
import { gameTwoDRuntime } from '../../../packages/studio/src/official-extensions/game-2d/runtime'
import { buildPreviewDoc } from '../../../packages/studio/src/preview/bootstrap'
import { comportamento, esperar, valor } from './construtor-poderes-criterios'
import { CAIXA_MEDIDA_NAVE } from './meu-jeito-arte'
import { type JeitoAula, jeitoChecks, todasAsSecoesJeito } from './meu-jeito-criterios'
import { chaveDaSecao, JEITO_MUTACOES } from './meu-jeito-navegador-casos'
import { jeitoChegou, projetoJeito } from './meu-jeito-projeto'

const root = resolve(import.meta.dirname, '../../..'),
  runtime = resolve(root, 'packages/studio-runtime/runtime'),
  studio = resolve(root, 'packages/studio')
const driver = Bun.resolveSync(
  'playwright-core',
  dirname(Bun.resolveSync('@playwright/test', studio)),
)
const scope = '__sz0123456789abcdef01234567'

/** A prova da caixa (não é objetivo do curso): a medida do desenho chegou, e a escolha manda. */
const provaDaCaixa = comportamento(
  'prova-da-caixa',
  'A caixa medida da nave chegou ao jogo e a escolha de 75% vale.',
  '',
  [esperar(50)],
  valor('nave._hitboxArt.w', 'equals', CAIXA_MEDIDA_NAVE.w),
  [
    { afterStep: 0, expect: valor('nave._hitboxManual', 'equals', true as never) },
    { afterStep: 0, expect: valor('nave._hitboxScale', 'equals', 0.75) },
  ],
)

function sondar(path: string): SectionProjectCheck {
  const passo = Number(process.argv.find((a) => a.startsWith('--passo='))?.slice(8) ?? 400)
  const antes = Number(process.argv.find((a) => a.startsWith('--antes='))?.slice(8) ?? 1)
  return {
    id: 'sonda',
    label: 'sonda',
    rule: {
      type: 'behavior',
      steps: [
        esperar(antes),
        { action: 'press', key: 'Enter', holdMs: 40 },
        ...Array.from({ length: 8 }, () => esperar(passo)),
      ],
      expect: { target: { kind: 'value', path }, compare: 'truthy' },
      checkpoints: Array.from({ length: 8 }, (_, i) => ({
        afterStep: i + 2,
        expect: { target: { kind: 'value' as const, path }, compare: 'equals' as const, value: -1 },
      })),
    },
  }
}

type Veredito = { id: string; passed: boolean; message?: string }

async function rodar(
  aula: JeitoAula,
  secao: string,
  etapa: Parameters<typeof projetoJeito>[0],
  cenario: string,
  sonda?: string,
): Promise<{ ok: boolean; vereditos: Veredito[]; leituras: string[] }> {
  const mutacao = JEITO_MUTACOES[chaveDaSecao(aula, secao)]?.[cenario]
  if (!mutacao) throw Error(`Cenário desconhecido: ${aula}/${secao}/${cenario}`)
  const dir = resolve(root, `.cache/meu-jeito-check-${aula}-${secao}-${cenario}`)
  mkdirSync(dir, { recursive: true })
  for (const f of readdirSync(runtime))
    if (f.endsWith('.mjs')) {
      let s = readFileSync(resolve(runtime, f), 'utf8')
      if (f === 'check-objectives.mjs') {
        s = s.replace(
          "from 'playwright-core'",
          `from ${JSON.stringify(pathToFileURL(driver).href)}`,
        )
        if (process.argv.includes('--um-por-vez'))
          s = s.replace('const CONCURRENCY = 3', 'const CONCURRENCY = 1')
      }
      writeFileSync(resolve(dir, f), s)
    }
  const p = projetoJeito(etapa)
  const js = mutacao.aplicar(p.files['script.js'])
  const assets = mutacao.arte ? mutacao.arte(p.assets) : p.assets
  writeFileSync(
    resolve(dir, 'game.html'),
    buildPreviewDoc({
      html: p.files['index.html'],
      css: p.files['style.css'],
      js: instrumentCheckScript(js, scope),
      checkScope: scope,
      extensionScripts: [gameTwoDRuntime],
      assets: Object.fromEntries(assets.map((a) => [a.name, a.dataUrl])),
      assetsMeta: assetMetaManifest(assets),
      runtimeInspection: true,
    }),
  )
  const objetivos = sonda
    ? [sondar(sonda)]
    : [
        ...jeitoChecks(aula, secao as never).filter((c) => isExecutionRule(c.rule)),
        ...(cenario === 'correto' && jeitoChegou(etapa, 'nave-imagem') ? [provaDaCaixa] : []),
      ]
  if (objetivos.some((c) => !isSectionExecutionRule(c.rule)))
    throw Error('Contrato de execução inválido')
  writeFileSync(
    resolve(dir, 'check-options.json'),
    JSON.stringify({
      mode: 'classic',
      scope,
      objectives: objetivos,
      deadlineMs: 90000,
      screenshots: false,
    }),
  )
  const child = Bun.spawn(['node', resolve(dir, 'check-objectives.mjs')], {
    cwd: dir,
    env: {
      ...process.env,
      SZ_CHECK_CHROMIUM: process.env.SZ_CHECK_CHROMIUM ?? chromium.executablePath(),
    },
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
  const [code, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
  if (code) throw Error(stderr)
  const result = JSON.parse(readFileSync(resolve(dir, 'check-result.json'), 'utf8'))
  const observacoes = result.observations as {
    id: string
    final?: { value?: { value?: unknown } }
    checkpoints?: { final?: { value?: { value?: unknown } } }[]
  }[]
  const leituras = observacoes.map(
    (o) =>
      `${o.id}: ${JSON.stringify(o.final?.value?.value)} ${JSON.stringify((o.checkpoints ?? []).map((c) => c.final?.value?.value))}`,
  )
  const vereditos = objetivos.map((o) => {
    const v = judgeExecutionObservation(
      o.rule as SectionExecutionRule,
      result.observations.find((x: { id: string }) => x.id === o.id),
    )
    return { id: o.id, passed: v.passed, ...(v.passed ? {} : { message: v.detail }) }
  })
  const errados = vereditos.filter((v) => v.passed === mutacao.jogo.includes(v.id))
  return { ok: !sonda && errados.length === 0, vereditos, leituras }
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const sonda = process.argv.find((a) => a.startsWith('--sonda='))?.slice(8)
const alvo = args.length
  ? todasAsSecoesJeito().filter(([a, s]) => a === Number(args[0]) && s === args[1])
  : todasAsSecoesJeito()
if (!alvo.length) throw Error(`Parte desconhecida: ${args.join(' ')}`)
const falhas: string[] = []
for (const [aula, secao, etapa] of alvo) {
  const cenarios = sonda
    ? ['correto']
    : args[2]
      ? [args[2]]
      : Object.keys(JEITO_MUTACOES[chaveDaSecao(aula, secao)] ?? {})
  for (const cenario of cenarios) {
    const r = await rodar(aula, secao, etapa, cenario, sonda)
    const caiu = r.vereditos.filter((v) => !v.passed).map((v) => v.id)
    console.log(
      `${r.ok ? 'OK  ' : sonda ? 'SONDA' : 'ERRO'} ${aula}/${secao}/${cenario}: ${r.vereditos.length} objetivos, reprovados [${caiu.join(', ')}]`,
    )
    if (sonda || process.argv.includes('--observar') || !r.ok)
      for (const l of r.leituras) console.log(`     ${l}`)
    if (!r.ok && !sonda) {
      for (const v of r.vereditos) if (!v.passed) console.log(`     ${v.id}: ${v.message}`)
      falhas.push(`${aula}/${secao}/${cenario}`)
    }
  }
}
if (falhas.length) {
  console.error('Fora do esperado:', falhas.join(', '))
  process.exit(1)
}
if (!sonda) console.log('Todos os cenários no esperado.')
