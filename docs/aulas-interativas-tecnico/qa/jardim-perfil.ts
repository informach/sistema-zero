import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { judgeExecutionObservation } from '../../../packages/core/src/learning/project-execution'

const root = resolve(import.meta.dirname, '../../..')
const scenario = process.argv.find((a) => a.startsWith('--scenario='))?.slice(11) ?? 'correto'
if (
  !['correto', 'sem-movimento', 'sem-memoria', 'sem-decisao', 'sem-guarda', 'renomeada'].includes(
    scenario,
  )
)
  throw Error('Cenário inválido')
const dir = resolve(root, `.cache/jardim-check-3d-${scenario}`)
const prepare = Bun.spawn(
  ['bun', 'docs/aulas-interativas-tecnico/qa/jardim-browser.ts', '3d', scenario, '--prepare-only'],
  { cwd: root, stdout: 'inherit', stderr: 'inherit' },
)
if (await prepare.exited) throw Error('Preparação do projeto oficial falhou')
const file = resolve(dir, 'check-objectives.mjs')
let code = readFileSync(file, 'utf8')
const once = (from: string, to: string) => {
  if (code.split(from).length !== 2) throw Error(`Ponto de instrumentação mudou: ${from}`)
  code = code.replace(from, to)
}
once(
  'let browser',
  `const profileStart=performance.now();
function profile(phase,id){console.error('SZ_PROFILE:'+JSON.stringify({phase,id,ms:Math.round(performance.now()-profileStart)}))}
let browser`,
)
once(
  '  const queue = objectives.map',
  `  profile('browser-ready');
const queue = objectives.map
`,
)
once(
  'async function runObjective(objective, index) {',
  `async function runObjective(objective, index) {
  profile('objective-start',objective.id)`,
)
once(
  '    const probe = await openProbe(page)',
  `    profile('html-loaded',objective.id);
const probe = await openProbe(page)
`,
)
once(
  '    await startGame(page, probe)',
  `    await startGame(page, probe);
    profile('game-ready',objective.id)`,
)
once(
  '    await runSteps(page, rule.steps, probe, capture)',
  `    profile('steps-start',objective.id);
    await runSteps(page, rule.steps, probe, capture)
profile('steps-end', objective.id)
`,
)
// Only the ordinary behavior path; the special script/idle branches are unchanged.
once(
  '    const final = await readTarget(probe, rule.expect.target, lines)',
  `    profile('final-read',objective.id);
const final = await readTarget(probe, rule.expect.target, lines)
`,
)
if (process.argv.includes('--parallel-low-pixels')) {
  once('  const concurrency = renders3d ? 1 : CONCURRENCY', '  const concurrency = 2')
  once('deviceScaleFactor: renders3d ? 0.5 : 1', 'deviceScaleFactor: renders3d ? 0.15 : 1')
}
writeFileSync(file, code)
const options = JSON.parse(readFileSync(resolve(dir, 'check-options.json'), 'utf8'))
options.screenshots = false
writeFileSync(resolve(dir, 'check-options.json'), JSON.stringify(options))
const runs = []
for (let sample = 0; sample < (scenario === 'correto' ? 3 : 1); sample++) {
  const started = performance.now()
  const child = Bun.spawn(['node', file], {
    cwd: dir,
    stdout: 'pipe',
    stderr: 'pipe',
    env: process.env,
  })
  const [exit, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
  const phases = stderr
    .split('\n')
    .filter((line) => line.startsWith('SZ_PROFILE:'))
    .map((line) => JSON.parse(line.slice('SZ_PROFILE:'.length)))
  if (exit) throw Error(`Executor falhou: ${stderr.slice(-3000)}`)
  const output = JSON.parse(readFileSync(resolve(dir, 'check-result.json'), 'utf8'))
  const verdicts = options.objectives.map((o) => ({
    id: o.id,
    ...judgeExecutionObservation(
      o.rule,
      output.observations.find((x) => x.id === o.id),
    ),
  }))
  const result = {
    scenario,
    sample,
    elapsedMs: Math.round(performance.now() - started),
    phases,
    verdicts,
  }
  runs.push(result)
  writeFileSync(
    resolve(
      root,
      process.argv.includes('--parallel-low-pixels')
        ? '.cache/jardim-perfil-parallel.json'
        : '.cache/jardim-perfil.json',
    ),
    JSON.stringify(runs, null, 2),
  )
  console.log(JSON.stringify(result))
  const expected = (id: string) =>
    scenario === 'sem-movimento'
      ? false
      : scenario === 'sem-memoria'
        ? !['com-regador', 'uma-vez'].includes(id)
        : scenario === 'sem-decisao'
          ? id !== 'sem-regador'
          : scenario === 'sem-guarda'
            ? id !== 'uma-vez'
            : true
  if (verdicts.some((v) => v.passed !== expected(v.id)))
    throw Error('Perfil não qualifica: projeto oficial reprovado')
}
