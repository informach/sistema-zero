import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import { unzipSync } from 'fflate'
import { build, type PreviewServer, preview } from 'vite'
import { conferirPacote } from './fixtures/multiplayer-python-download/conferir'
import { MOTORES_PYTHON_DA_BANCADA } from './fixtures/multiplayer-python-download/motores'
import {
  abrirQuatroTelas,
  type Focar,
  focarTela,
  jogarExemplo,
  mesmaDecisao,
  type PlanoDoExemplo,
  usarExemplo,
} from './fixtures/multiplayer-reference-examples/sala'

/**
 * MP-51: a tela de cada exemplo de referência Python (cinco motores, três modos e o híbrido do
 * Pygame Zero) no editor de verdade (`StudioEditor`, a bancada do "Baixar o código" da MP-49 com o
 * laboratório e a galeria da equipe ligados), com o Python REAL da release de QA: a seção
 * "Exemplos de referência" troca o `main.py`, as quatro telas abrem (quatro execuções protegidas,
 * cada uma com o seu Pyodide), cada jogador anda só o seu personagem pela seta da tela dele e o
 * Jogador 1 joga o que o exemplo pede, conferido no que a sala confirmou para cada tela.
 *
 * Depois, o "Baixar o código" do mesmo editor entrega o zip do exemplo (conferido como na MP-49) e
 * o guarda em `MP51_BAIXADOS/<navegador>/<exemplo>.zip`; o passo seguinte do job roda os zips no
 * pacote local (`scripts/test-local-multiplayer.ts --exemplos`).
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_EXAMPLES_PORT ?? '5313')
const baixados = process.env.MP51_BAIXADOS
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const { planos, fontesPython, exemplosPython, lancamento } = JSON.parse(
  execFileSync(
    'bun',
    [
      '--no-env-file',
      'packages/studio/e2e-runtime/fixtures/multiplayer-reference-examples/dados.ts',
    ],
    { cwd: repo, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 },
  ),
) as {
  planos: PlanoDoExemplo[]
  fontesPython: Record<string, string>
  exemplosPython: Record<string, string>
  lancamento: Record<string, unknown>
}
let root: string, server: PreviewServer
let configuration: string, distribution: string
const esqueletos: Record<string, string> = {}

test.beforeAll(async () => {
  test.setTimeout(300_000)
  if (!baixados) throw new Error('Defina MP51_BAIXADOS.')
  const motores = Object.values(MOTORES_PYTHON_DA_BANCADA)
  const respostas = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    ...motores.map((motor) => fetch(`${probe}/project/${motor.modelo}`)),
  ])
  for (const resposta of respostas) expect(resposta.ok).toBe(true)
  const corpos = await Promise.all(respostas.map((r) => r.text()))
  configuration = corpos[0] ?? ''
  distribution = corpos[1] ?? ''
  for (const [indice, motor] of motores.entries())
    esqueletos[motor.motor] = corpos[indice + 2] ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-mp51-exemplos-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-download', import.meta.url))
  await build({
    configFile,
    root: fixture,
    logLevel: 'warn',
    build: { outDir: root, emptyOutDir: true, target: 'esnext' },
  })
  server = await preview({
    configFile,
    root: fixture,
    build: { outDir: root },
    // Os cabeçalhos do editor clássico (`/estudio`), como nas bancadas do laboratório Python:
    // COOP same-origin, sem COEP (o Firefox não tem iframe `credentialless`).
    preview: {
      host: '127.0.0.1',
      port: benchPort,
      strictPort: true,
      headers: { 'Cross-Origin-Embedder-Policy': 'unsafe-none' },
    },
  })
})

test.afterAll(async () => {
  if (server) await server.close()
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-mp51-exemplos-')
  )
    await rm(root, { recursive: true, force: true })
})

async function abrirEditor(page: Page, plano: PlanoDoExemplo, erros: string[]) {
  page.on('pageerror', (erro) => erros.push(String(erro)))
  // O que as telas Python escrevem no console (o erro do programa, com a linha), para a falha dizer
  // o porquê. O aviso de CSP do carregador do Pyodide no Firefox não é do jogo.
  page.on('console', (mensagem) => {
    const texto = mensagem.text()
    if (mensagem.type() === 'error' && !texto.includes('Content-Security-Policy'))
      erros.push(`console: ${texto.slice(0, 2_000)}`)
  })
  const motor = MOTORES_PYTHON_DA_BANCADA[plano.motor]
  if (!motor) throw new Error(`Sem a bancada do ${plano.motor}`)
  const jogo = {
    motor: plano.motor,
    bancada: motor.bancada,
    nome: `mp51-${plano.arquivo}`,
    fonte: fontesPython[plano.id],
    laboratorio: true,
  }
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(esqueletos[plano.motor]!)))
  await page.route('**/jogo.json', (route) => route.fulfill(json(JSON.stringify(jogo))))
  await page.goto(`http://127.0.0.1:${benchPort}/?motor=${motor.bancada}`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await expect(page.getByRole('tab', { name: 'Quatro jogadores' })).toBeVisible({ timeout: 60_000 })
  return jogo
}

/**
 * A tela Python do jogador recebe o foco pelo clique do botão do meio num canto do jogo: o clique
 * do botão principal (ou o toque) também é um controle e leva o personagem na direção dele, e o
 * foco por script não bastava no WebKit (o quadro dizia ter o foco e a seta caía na tela de antes).
 */
const focar: Focar = async (page, vaga) => {
  const quadro = page.locator(`iframe[title="Tela do Jogador ${vaga}"]`)
  const canvas = page
    .frameLocator(`iframe[title="Tela do Jogador ${vaga}"]`)
    .locator('canvas')
    .first()
  await focarTela(quadro, () =>
    canvas.click({ button: 'middle', position: { x: 5, y: 5 }, timeout: 60_000 }),
  )
}

test.describe('MP-51: a tela de cada exemplo de referência Python e o zip baixado', () => {
  for (const plano of planos.filter((item) => item.linguagem === 'python'))
    test(`${plano.nome} (${plano.id})`, async ({ page, browserName }) => {
      test.setTimeout(900_000)
      const erros: string[] = []
      const jogo = await abrirEditor(page, plano, erros)
      await usarExemplo(page, plano)
      await abrirQuatroTelas(page, 420_000, erros)
      try {
        await jogarExemplo(page, focar, plano)
      } catch (erro) {
        throw new Error(`${String(erro)}\nConsole das telas:\n${erros.slice(-12).join('\n')}`)
      }
      await mesmaDecisao(page)
      await page.getByRole('button', { name: 'Encerrar' }).click()
      await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)

      // O código do exemplo, baixado pelo mesmo editor: o zip leva o main.py do exemplo.
      await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
      const baixando = page.waitForEvent('download', { timeout: 240_000 })
      await page.getByRole('menuitem', { name: 'Baixar o código', exact: true }).click()
      const download = await baixando
      expect(download.suggestedFilename()).toBe(`${jogo.nome}.zip`)
      const caminho = await download.path()
      if (!caminho) throw new Error('O download não chegou ao disco.')
      const bytes = new Uint8Array(await readFile(caminho))
      expect(bytes.byteLength).toBeGreaterThan(1_000_000)
      expect(bytes.byteLength).toBeLessThan(64 * 1024 * 1024)
      conferirPacote(
        unzipSync(bytes),
        { motor: plano.motor, modo: plano.modo, fonte: exemplosPython[plano.id] ?? '' },
        { lancamento, benchPort, probe },
      )
      const pasta = join(baixados!, browserName)
      await mkdir(pasta, { recursive: true })
      await writeFile(join(pasta, `${plano.arquivo}.zip`), bytes)
      // Erros da página (o console das telas só explica as falhas acima).
      expect(erros.filter((erro) => !erro.startsWith('console: '))).toEqual([])
    })
})
