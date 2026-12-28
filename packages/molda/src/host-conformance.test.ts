/**
 * Conformidade com o HOST: o que precisa existir fora deste pacote para o
 * Molda chegar em staging/prod. Lê configurações e definições puras do catálogo,
 * sem executar CLIs ou inicializar serviços de outro pacote.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CATALOG_SEED_PRODUCTS } from '../../catalog/scripts/catalog-seed-definitions'

const ROOT = resolve(import.meta.dir, '../../..')

function read(path: string): string {
  return readFileSync(resolve(ROOT, path), 'utf8')
}

describe('host kids', () => {
  test('configuração Railway do kids vigia o pacote', () => {
    expect(read('.railway/services/community-kids.json')).toContain('/packages/molda/**')
  })

  test('ci.yml mapeia packages/molda para o deploy do kids', () => {
    const ci = read('.github/workflows/ci.yml')
    expect(ci).toMatch(/packages\/molda\/\*\)[^\n]*add community-kids/)
  })

  test('kids depende do pacote, transpila e importa o CSS com fontes próprias da UI', () => {
    const pkg = JSON.parse(read('packages/community-kids/package.json')) as {
      dependencies: Record<string, string>
    }
    expect(pkg.dependencies['@sistemazero/molda']).toBe('workspace:*')
    expect(read('packages/community-kids/next.config.ts')).toContain("'@sistemazero/molda'")
    const css = read('packages/community-kids/src/app/globals.css')
    expect(css).toContain('@import "../../../molda/src/styles/molda.css";')
    expect(css).not.toContain('@source "../../../molda/src";')
    const moldaCss = read('packages/molda/src/styles/molda.css')
    expect(moldaCss).toContain('@source "../components";')
    expect(moldaCss).toContain('@source not "../components/**/*.test.{ts,tsx}";')
    // Todo @import antes de qualquer @source (regra do Tailwind v4). Só as LINHAS
    // de diretiva contam: os comentários do arquivo também falam de "@import".
    const lines = css.split('\n')
    let lastImport = -1
    lines.forEach((line, index) => {
      if (line.startsWith('@import ')) lastImport = index
    })
    const firstSource = lines.findIndex((line) => line.startsWith('@source '))
    expect(firstSource).toBeGreaterThan(-1)
    expect(lastImport).toBeLessThan(firstSource)
  })

  test('kids resolve Molda e Estúdio pela mesma cópia do Three.js', () => {
    const config = read('packages/community-kids/next.config.ts')
    expect(config).toContain("resolveAlias: { three: './node_modules/three' }")
    expect(config).toContain('three: threePackageRoot')
  })

  test('sidebar desktop rola os links sem esconder o rodapé', () => {
    const css = read('packages/community-kids/src/app/moldura.css')
    // A Faísca ajusta só o espaçamento em um seletor composto antes da regra comum.
    const lista = css.match(/^\s*\.kz-lateral__lista\s*\{([^{}]*)\}/m)?.[1] ?? ''
    expect(lista).toContain('flex: 1;')
    expect(lista).toContain('min-height: 0;')
    expect(lista).toContain('overflow-y: auto;')
  })

  test('rota, proxy e prefixo embarcado', () => {
    expect(existsSync(resolve(ROOT, 'packages/community-kids/src/app/(app)/molda/page.tsx'))).toBe(
      true,
    )
    expect(read('packages/community-kids/src/proxy.ts')).toContain("'/molda'")
    expect(read('packages/community-kids/src/lib/embedded-app-path.ts')).toContain(
      "export * from '@sistemazero/member-shell/lib/embedded-app-path'",
    )
    expect(read('packages/member-shell/src/lib/embedded-app-path.ts')).toContain("'/molda'")
    const nav = read('packages/community-kids/src/components/kids/nav.ts')
    // The host groups creative tools under Criar; keep the complete discovery path covered.
    expect(nav).toContain("href: '/criar'")
    expect(nav).toContain("'/molda'")
    // Nome, caminho e desenho de cada ferramenta em Criar moram num mapa só.
    expect(read('packages/community-kids/src/components/kids/criar/ferramentas.ts')).toContain(
      "href: '/molda'",
    )
    expect(read('packages/community-kids/src/app/(app)/criar/page.tsx')).toContain(
      'escolhasDoCriar',
    )
  })
})

describe('member-shell e catálogo', () => {
  test('portão da faixa e refs de acesso', () => {
    // As ferramentas pela faixa (T8b): o portão do Molda mora no shell.
    const gate = read('packages/member-shell/src/lib/learner-tools.ts')
    expect(gate).toContain('moldaToolAccessFromTools')
    expect(gate).not.toContain('journeyLevelAtLeast')
    expect(gate).not.toContain('moldaPreviewLevel')
    expect(read('packages/community-kids/src/app/(app)/molda/page.tsx')).toContain(
      "hasTool(tools, 'molda')",
    )
    const clients = read('packages/member-shell/src/server/clients.ts')
    expect(clients).toContain("MOLDA_ACCESS_REF = 'molda'")
    expect(clients).toContain('checkMoldaAccessReadonly')
  })

  test('seed do catálogo tem o produto molda', () => {
    const products = CATALOG_SEED_PRODUCTS.filter((product) => product.sku === 'molda')
    expect(products).toHaveLength(1)
    expect(products[0]).toMatchObject({
      slug: 'molda',
      kind: 'tool',
      status: 'active',
      fulfillment: { accessType: 'community', courseRef: 'molda' },
    })
  })
})

describe('documentação executável', () => {
  test('o plano separa testes unitários do Playwright', () => {
    const plan = read('docs/plans/2026-09-04-molda-design.md')
    expect(plan).toContain('bun run typecheck && bun test src && bun run check')
    expect(plan).not.toContain('bun run typecheck && bun test && bun run check')
  })
})

/**
 * ⚠️⚠️ A suíte roda em TRÊS processos (`test:1`..`test:3`), e não num só. A divisão nasceu do
 * segfault do Bun 1.3.11 no runner Linux, cuja causa foi medida depois: `terminate()` num Worker
 * cujo módulo ainda transpilava no pool de threads (ver `workers/workerHandshake.ts`, que é o
 * conserto). Ela fica porque espalha ~148 Workers em três processos mais curtos, e o custo dela
 * é o teste abaixo.
 *
 * O preço de dividir é este teste: lote que esquece um diretório NÃO reprova sozinho, ele
 * simplesmente deixa de rodar, e o verde passa a ser falso. Aqui a conta é fechada: tudo o
 * que existe em `src` precisa estar em exatamente um dos lotes.
 */
test('os lotes de teste cobrem TODO o src, sem sobra e sem repetição', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dir, '../package.json'), 'utf8'),
  ) as {
    scripts: Record<string, string>
  }
  const shards = ['test:1', 'test:2', 'test:3']
  expect(manifest.scripts.test).toBe(shards.map((name) => `bun run ${name}`).join(' && '))
  const covered = shards.flatMap((name) => {
    const script = manifest.scripts[name] ?? ''
    // O teto de 20 s é do PACOTE, não de um teste: o runner divide dois núcleos com 21
    // outros pacotes, e o padrão de 5 s reprovava o teste mais pesado por inanição.
    expect(script.startsWith('bun test --timeout 20000 ')).toBe(true)
    return script.slice('bun test --timeout 20000 '.length).trim().split(/\s+/)
  })
  expect(covered.length).toBe(new Set(covered).size)
  const present = readdirSync(resolve(import.meta.dir, '.'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() || /\.test\.tsx?$/.test(entry.name))
    .map((entry) => `src/${entry.name}`)
  expect(covered.slice().sort()).toEqual(present.slice().sort())
})
