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
  heroi,
  jogarExemplo,
  mesmaDecisao,
  type PlanoDoExemplo,
  type Sala,
  sala,
  usarExemplo,
  VAGAS,
} from './fixtures/multiplayer-reference-examples/sala'

/**
 * MP-51: a tela de cada exemplo de referência Python (cinco motores, três modos e o híbrido do
 * Pygame Zero) no editor de verdade (`StudioEditor`, a bancada do "Baixar o código" da MP-49 com o
 * laboratório e a galeria da equipe ligados), com o Python REAL da release de QA: a seção
 * "Exemplos de referência" troca o `main.py`, as quatro telas abrem (quatro execuções protegidas,
 * cada uma com o seu Pyodide), cada jogador anda só o seu personagem pela seta da tela dele e o
 * Jogador 1 joga o que o exemplo pede, conferido no que a sala confirmou para cada tela. No Pygame
 * Zero (programa sem `update`), o círculo que o jogo desenha na pose do Jogador 1 segue a pose nas
 * outras telas (`circuloNaPose`).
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

/** A cor do Jogador 1 nos exemplos (`CORES` do programa, a primeira de `SLOT_COLORS`). */
const COR_DO_JOGADOR_1 = [56, 189, 248] as const
/** O raio do círculo que o exemplo do Pygame Zero desenha na pose de cada personagem. */
const RAIO = 22

/** Kernel → pixel do Pygame Zero (640 × 480, a partir do centro, y desce, 32 por unidade). */
const noJogo = ([x, y]: readonly number[]) => [320 + x! * 32, 240 - y! * 32] as const

/** A cor de um ponto na tela do jogo da criança (o primeiro canvas do quadro, não a camada). */
async function corNaTela(page: Page, vaga: number, [x, y]: readonly number[]) {
  return page
    .frameLocator(`iframe[title="Tela do Jogador ${vaga}"]`)
    .locator('canvas')
    .first()
    .evaluate(
      (canvas, [px, py]) => {
        const tela = canvas as HTMLCanvasElement
        const razao = tela.width / 640
        const ponto = tela
          .getContext('2d')!
          .getImageData(Math.round(px! * razao), Math.round(py! * razao), 1, 1).data
        return [ponto[0]!, ponto[1]!, ponto[2]!]
      },
      [x, y],
    )
}

const daCor = (cor: readonly number[]) =>
  cor.every((valor, indice) => Math.abs(valor - COR_DO_JOGADOR_1[indice]!) <= 3)

/**
 * PGZERO-REDESENHO-20261231: o programa do exemplo do Pygame Zero não tem `update` e desenha o
 * círculo da cor da vaga na pose do Actor ligado. O Pygame Zero só chama o `draw` quando algo muda;
 * a pose que a sala confirma é uma mudança. Depois de o Jogador 1 andar, as outras telas desenham o
 * círculo dele onde a sala o deixou (e não onde ele começou), sem tecla nenhuma nelas.
 */
async function circuloNaPose(page: Page, plano: PlanoDoExemplo, inicio: Sala) {
  const atual = await sala(page)
  let conferidas = 0
  for (const vista of VAGAS.filter((vaga) => vaga !== 1)) {
    const agora = noJogo(heroi(atual, vista, 1, plano))
    // Outro círculo por cima (desenhado depois) esconderia o do Jogador 1: essa tela não conta.
    const coberto = VAGAS.some((dono) => {
      if (dono === 1) return false
      const [x, y] = noJogo(heroi(atual, vista, dono, plano))
      return Math.hypot(x - agora[0], y - agora[1]) < RAIO + 2
    })
    if (coberto) continue
    await expect
      .poll(async () => daCor(await corNaTela(page, vista, agora)), {
        message: `o círculo do Jogador 1 não está na pose dele na tela ${vista}`,
        timeout: 15_000,
        intervals: [250],
      })
      .toBe(true)
    const antes = noJogo(heroi(inicio, vista, 1, plano))
    if (Math.hypot(antes[0] - agora[0], antes[1] - agora[1]) > 2 * RAIO + 4)
      expect(
        daCor(await corNaTela(page, vista, antes)),
        `o círculo do Jogador 1 ficou onde ele começou na tela ${vista}`,
      ).toBe(false)
    conferidas++
  }
  expect(conferidas, 'nenhuma tela teve o círculo do Jogador 1 à vista').toBeGreaterThan(0)
}

test.describe('MP-51: a tela de cada exemplo de referência Python e o zip baixado', () => {
  for (const plano of planos.filter((item) => item.linguagem === 'python'))
    test(`${plano.nome} (${plano.id})`, async ({ page, browserName }) => {
      test.setTimeout(900_000)
      const erros: string[] = []
      const jogo = await abrirEditor(page, plano, erros)
      await usarExemplo(page, plano)
      await abrirQuatroTelas(page, 420_000, erros)
      const inicio = await sala(page)
      try {
        await jogarExemplo(page, focar, plano)
      } catch (erro) {
        throw new Error(`${String(erro)}\nConsole das telas:\n${erros.slice(-12).join('\n')}`)
      }
      await mesmaDecisao(page)
      if (plano.motor === 'python-pgzero') await circuloNaPose(page, plano, inicio)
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
