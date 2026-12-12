// Os objetivos que RODAM o jogo do extra "Minha primeira peça" (Aula 2) no executor de verdade
// (`studio-runtime`, Chromium com WebGL por software), no molde do `poderes-objetivos-navegador.ts`.
// Uso: bun docs/aulas-interativas-tecnico/qa/minha-peca-browser.ts [cenário]
// Cenários:
// - correto: o gabarito (o foguete do Molda em cima da base dourada; o extra muda a mensagem). Tudo passa.
// - peca-larga: o gabarito com uma peça larga e baixa (Caixa e Cone lado a lado, como a oficina
//   monta). Tudo passa: a peça cai até a base, então o encontro não depende da forma.
// - sem-peca: o projeto de entrada, com o modelo minha-peca nos materiais (a vaga de arte o põe
//   na aula da criança): nenhum objeto peca, então os dois objetivos de execução reprovam.
// - outro-modelo: a peça criada com o modelo do herói. O modelo carrega, mas não é o da vaga:
//   o ponto de conferência do nome reprova o objetivo da peça. O extra passa: com a gravidade, a
//   peça pousa na base, seja qual for o modelo, e o herói encosta nela (antes, a caixa rasa do
//   herói ficava parada em y 1, acima dos pés de quem anda).
// - sem-extra: o gabarito sem o encontro do herói com a peça: só o extra reprova.
// - z-sem-menos: o z da peça sem o menos (3 no lugar de -3). A peça fica fora da base, o chão dela,
//   e cai para sempre: o ponto de conferência da altura reprova o objetivo da peça, e o extra
//   reprova junto (o herói não alcança).
// Usa o Chromium de `SZ_CHECK_CHROMIUM` (padrão: o do Playwright instalado).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import {
  isExecutionRule,
  isSectionExecutionRule,
  judgeExecutionObservation,
  type SectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import { instrumentCheckScript } from '../../../packages/studio/src/check/instrumentCheckScript'
import { asset3DManifest } from '../../../packages/studio/src/core/projectAssets'
import { gameThreeDExtension } from '../../../packages/studio/src/official-extensions/game-3d'
import { gameThreeDRuntimeWithoutPlatform } from '../../../packages/studio/src/official-extensions/game-3d/runtime'
import { buildPreviewDoc } from '../../../packages/studio/src/preview/bootstrap'
import { minhaPecaChecks } from './minha-peca-criterios'
import {
  ACHEI,
  LUGAR_DA_PECA,
  MODELO_DO_HEROI,
  montarProjetoMinhaPeca,
  OBJETO_PECA,
  pecaDeExemplo,
  VAGA_PECA,
} from './minha-peca-projeto'

const root = resolve(import.meta.dirname, '../../..'),
  runtime = resolve(root, 'packages/studio-runtime/runtime'),
  studio = resolve(root, 'packages/studio')
const scenario = process.argv[2] ?? 'correto'
const REPROVA: Record<string, string[]> = {
  correto: [],
  'peca-larga': [],
  'sem-peca': ['peca-carregada', 'achei-a-peca'],
  'outro-modelo': ['peca-carregada'],
  'sem-extra': ['achei-a-peca'],
  'z-sem-menos': ['peca-carregada', 'achei-a-peca'],
}
if (!REPROVA[scenario]) throw Error(`Cenário desconhecido: ${scenario}`)
const dir = resolve(root, `.cache/minha-peca-check-${scenario}`)
mkdirSync(dir, { recursive: true })
const driver = Bun.resolveSync(
  'playwright-core',
  dirname(Bun.resolveSync('@playwright/test', studio)),
)
const version = JSON.parse(readFileSync(resolve(runtime, 'package.json'), 'utf8')).dependencies
  .three
// O three.js pinado do executor; sem o node_modules do runtime instalado, o do Estúdio (mesma versão).
const threeDir = existsSync(resolve(runtime, 'node_modules/three'))
  ? resolve(runtime, 'node_modules/three')
  : resolve(studio, 'node_modules/three')
for (const f of readdirSync(runtime))
  if (f.endsWith('.mjs')) {
    let s = readFileSync(resolve(runtime, f), 'utf8')
    if (f === 'check-objectives.mjs')
      s = s.replace("from 'playwright-core'", `from ${JSON.stringify(pathToFileURL(driver).href)}`)
    if (f === 'check-javascript-modules.mjs')
      s = s.replace(
        /export async function createImageThreeModuleResolver\(\) \{[\s\S]*$/m,
        `export async function createImageThreeModuleResolver(){return createPinnedThreeModuleResolver(${JSON.stringify(threeDir)},${JSON.stringify(version)})}`,
      )
    writeFileSync(resolve(dir, f), s)
  }

const p = await montarProjetoMinhaPeca(scenario === 'sem-peca' ? 'inicio' : 'gabarito')
let js = p.files['script.js']
if (scenario === 'outro-modelo')
  js = js.replace(
    `createModelFile(cena, "${VAGA_PECA}"`,
    `createModelFile(cena, "${MODELO_DO_HEROI}"`,
  )
if (scenario === 'sem-extra')
  js = js.replace(
    new RegExp(
      `\\n *SZGame3D\\.onTouch\\(heroi, ${OBJETO_PECA}, \\(\\) => \\{\\n.*${ACHEI}.*\\n *\\}\\);`,
    ),
    '',
  )
if (scenario === 'z-sem-menos')
  js = js.replace(
    `setPosition(${OBJETO_PECA}, ${LUGAR_DA_PECA.x}, ${LUGAR_DA_PECA.y}, ${LUGAR_DA_PECA.z})`,
    `setPosition(${OBJETO_PECA}, ${LUGAR_DA_PECA.x}, ${LUGAR_DA_PECA.y}, ${-LUGAR_DA_PECA.z})`,
  )
if (!['correto', 'sem-peca', 'peca-larga'].includes(scenario) && js === p.files['script.js'])
  throw Error(`Mutação não aplicada: ${scenario}`)
// Na aula da criança o modelo está nos materiais nos DOIS casos (a vaga de arte o põe): o que muda
// é se o jogo cria o objeto com ele.
const exemplo = await pecaDeExemplo(scenario === 'peca-larga' ? 'larga' : 'foguete')
const assets = [...(p.assets ?? []).filter((a) => a.name !== VAGA_PECA), exemplo]
const scope = '__sz0123456789abcdef01234567'
writeFileSync(
  resolve(dir, 'game.html'),
  buildPreviewDoc({
    html: p.files['index.html'],
    css: p.files['style.css'],
    js: instrumentCheckScript(js, scope),
    checkScope: scope,
    extensionScripts: [gameThreeDRuntimeWithoutPlatform],
    extensionImports: gameThreeDExtension.runtime?.esmImports,
    models3d: asset3DManifest(assets),
    runtimeInspection: true,
  }),
)
// `--sonda=a,b,c`: lê esses caminhos depois de 1 s (para medir alturas e caixas), sem julgar nada.
const sonda = process.argv.find((a) => a.startsWith('--sonda='))?.slice(8)
const objectives = sonda
  ? sonda.split(',').map((path, i) => ({
      id: `sonda-${i}`,
      label: path,
      rule: {
        type: 'behavior' as const,
        steps: [{ action: 'wait' as const, ms: 1000 }],
        expect: { target: { kind: 'value' as const, path }, compare: 'truthy' as const },
      },
    }))
  : minhaPecaChecks.filter((c) => isExecutionRule(c.rule))
if (objectives.some((c) => !isSectionExecutionRule(c.rule)))
  throw Error('Contrato de execução inválido')
writeFileSync(
  resolve(dir, 'check-options.json'),
  JSON.stringify({ mode: 'classic', scope, objectives, deadlineMs: 90000, screenshots: true }),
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
if (sonda) {
  for (const o of result.observations as { id: string; final?: { value?: unknown } }[])
    console.log(objectives.find((x) => x.id === o.id)?.label, JSON.stringify(o.final))
  process.exit(0)
}
const verdicts = objectives.map((o) => ({
  id: o.id,
  ...judgeExecutionObservation(
    o.rule as SectionExecutionRule,
    result.observations.find((x: { id: string }) => x.id === o.id),
  ),
}))
console.log(scenario, JSON.stringify(verdicts, null, 2))
const expected = (id: string) => !REPROVA[scenario]?.includes(id)
const errados = verdicts.filter((v) => v.passed !== expected(v.id))
if (errados.length) {
  console.error('Fora do esperado:', errados.map((v) => v.id).join(', '))
  process.exit(1)
}
console.log('OK', scenario)
