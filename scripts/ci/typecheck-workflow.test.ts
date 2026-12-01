import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { discoverTypecheckPackages, planTypecheckShards } from './typecheck-workspaces.mjs'

const workflow = Bun.YAML.parse(readFileSync('.github/workflows/ci.yml', 'utf8')) as {
  jobs: {
    ci: {
      needs: string[]
      if: string
      steps: { name: string; run?: string; env?: Record<string, string> }[]
    }
    typecheck: {
      env: Record<string, string>
      strategy: { 'fail-fast': boolean; 'max-parallel': number; matrix: { shard: number[] } }
      steps: { name: string; run?: string }[]
    }
  }
}
const etapa = workflow.jobs.typecheck.steps.find(
  (s) => s.name === 'Typecheck (todos os pacotes, um grupo por runner)',
)!

function executar(falhar: boolean) {
  const pasta = mkdtempSync(join(tmpdir(), 'sz-ci-typecheck-'))
  // O alvo é imutável e conferido antes do ensaio e de qualquer remoção recursiva.
  if (
    dirname(resolve(pasta)) !== resolve(tmpdir()) ||
    !basename(pasta).startsWith('sz-ci-typecheck-')
  )
    throw Error('Diretório temporário fora do alvo esperado')
  try {
    writeFileSync(
      join(pasta, 'package.json'),
      JSON.stringify({
        name: 'qa-typecheck',
        private: true,
        workspaces: ['packages/*'],
      }),
    )
    mkdirSync(join(pasta, 'scripts', 'ci'), { recursive: true })
    for (const file of ['typecheck-workspaces.mjs', 'typecheck-durations.json'])
      writeFileSync(join(pasta, 'scripts', 'ci', file), readFileSync(join('scripts', 'ci', file)))
    for (const nome of ['a', 'b']) {
      mkdirSync(join(pasta, 'packages', nome), { recursive: true })
      writeFileSync(
        join(pasta, 'packages', nome, 'package.json'),
        JSON.stringify({
          name: `@qa/${nome}`,
          scripts: { typecheck: `bun ../../probe.mjs ${nome}` },
        }),
      )
    }
    writeFileSync(
      join(pasta, 'probe.mjs'),
      String.raw`
import {openSync, closeSync, appendFileSync, unlinkSync} from 'node:fs';
import {join} from 'node:path';
const nome=process.argv[2], trava=join(import.meta.dirname,'compilador.lock'), trace=join(import.meta.dirname,'trace.jsonl');
const fd=openSync(trava,'wx');
appendFileSync(trace,JSON.stringify({nome,fase:'inicio'})+'\n');
try { await new Promise(r=>setTimeout(r,350)); }
finally { closeSync(fd); unlinkSync(trava); }
appendFileSync(trace,JSON.stringify({nome,fase:'fim'})+'\n');
if(process.env.QA_TYPECHECK_FALHAR==='1') process.exitCode=23;
`,
    )
    const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
    const resultado = spawnSync(shell, ['--noprofile', '--norc', '-c', etapa.run!], {
      cwd: pasta,
      env: {
        ...process.env,
        ...workflow.jobs.typecheck.env,
        TYPECHECK_SHARD: '0',
        TYPECHECK_SHARDS: '1',
        QA_TYPECHECK_FALHAR: falhar ? '1' : '0',
      },
      encoding: 'utf8',
      timeout: 15_000,
    })
    const trace = readFileSync(join(pasta, 'trace.jsonl'), 'utf8')
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s) as { nome: string; fase: string })
    return { resultado, trace }
  } finally {
    // Só remove o diretório criado para este ensaio, dentro do diretório temporário.
    rmSync(pasta, { recursive: true, force: true })
  }
}

test('a etapa real verifica todos os pacotes sem sobrepor compiladores', () => {
  const { resultado, trace } = executar(false)
  expect(resultado.status, resultado.stdout + resultado.stderr).toBe(0)
  expect(trace.map((r) => r.fase)).toEqual(['inicio', 'fim', 'inicio', 'fim'])
  expect(trace[0]?.nome).toBe(trace[1]?.nome)
  expect(trace[2]?.nome).toBe(trace[3]?.nome)
  expect(new Set(trace.map((r) => r.nome))).toEqual(new Set(['a', 'b']))
}, 20_000)

test('grupos preservam todos os scripts de todos os workspaces exatamente uma vez', () => {
  const manifests = discoverTypecheckPackages(process.cwd()),
    hints = JSON.parse(readFileSync('scripts/ci/typecheck-durations.json', 'utf8')),
    groups = planTypecheckShards(manifests, hints.packages, 4),
    all = groups.flatMap((group) => group.packages.map((pkg) => pkg.name))
  expect([...all].sort()).toEqual(manifests.map((pkg) => pkg.name).sort())
  expect(new Set(all).size).toBe(all.length)
  const direct = readdirSync('packages', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const path = join('packages', entry.name, 'package.json')
      if (!existsSync(path)) return []
      const manifest = JSON.parse(readFileSync(path, 'utf8'))
      return typeof manifest.scripts?.typecheck === 'string' ? [manifest.name] : []
    })
  expect([...all].sort()).toEqual(direct.sort())
  expect(groups.every((group) => group.packages.length > 0)).toBe(true)
  expect(workflow.jobs.typecheck.strategy.matrix.shard).toEqual([0, 1, 2, 3])
  expect(workflow.jobs.typecheck.strategy['max-parallel']).toBe(4)
  expect(workflow.jobs.typecheck.strategy['fail-fast']).toBe(false)
  expect(workflow.jobs.typecheck.env.NODE_OPTIONS).toBe('--max-old-space-size=8192')
})

test('pacote novo não desaparece por não possuir duração medida', () => {
  const packages = [
      { name: '@qa/new', directory: 'new' },
      { name: '@qa/old', directory: 'old' },
    ],
    groups = planTypecheckShards(packages, { '@qa/old': 10 }, 4)
  expect(groups.flatMap((group) => group.packages.map((pkg) => pkg.name)).sort()).toEqual([
    '@qa/new',
    '@qa/old',
  ])
  expect(() => planTypecheckShards(packages, {}, 0)).toThrow()
  expect(() => planTypecheckShards([packages[0], packages[0]], {}, 4)).toThrow()
})

test('ci obrigatório falha quando qualquer grupo falha, cancela ou pula, antes dos testes caros', () => {
  expect(workflow.jobs.ci.needs).toContain('typecheck')
  expect(workflow.jobs.ci.if).toBe(`\${{ always() }}`)
  const gate = workflow.jobs.ci.steps[0]
  expect(gate?.name).toBe('Exigir sucesso de todos os grupos de tipos')
  if (!gate?.run) throw new Error('Barreira de tipos ausente.')
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  for (const result of ['success', 'failure', 'cancelled', 'skipped', '']) {
    const child = spawnSync(shell, ['--noprofile', '--norc', '-c', gate.run], {
      env: { ...process.env, TYPECHECK_RESULT: result },
      encoding: 'utf8',
      timeout: 5000,
    })
    expect(child.error).toBeUndefined()
    expect(child.status === 0).toBe(result === 'success')
  }
})

test('erros não viram sucesso e o pacote seguinte também é verificado', () => {
  const { resultado, trace } = executar(true)
  expect(resultado.status).not.toBe(0)
  expect(resultado.error).toBeUndefined()
  expect(new Set(trace.filter((r) => r.fase === 'fim').map((r) => r.nome))).toEqual(
    new Set(['a', 'b']),
  )
}, 20_000)
