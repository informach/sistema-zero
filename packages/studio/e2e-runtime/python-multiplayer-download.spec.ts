import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import { unzipSync } from 'fflate'
import { build, type PreviewServer, preview } from 'vite'
import { COMMITTED_KERNEL_HASH } from '../../multiplayer-sim/src/committedKernel'
import { MULTIPLAYER_PYTHON_PACKAGE_FILES } from '../src/export/multiplayerPythonPackage.generated'

/**
 * MP-49 (simulado): o botão "Baixar o código" no navegador real, nos três motores de navegador,
 * para os cinco motores Python com o Multiplayer. O editor de verdade (`StudioEditor`) abre o
 * projeto; o clique no menu "Mais opções" → "Baixar o código" compila as regras no quadro de análise
 * da distribuição (o mesmo do laboratório), busca o kernel do app e monta o zip. O spec recebe o
 * download (`page.waitForEvent('download')`), confere o nome, o tamanho, o `partida.json`, o
 * `versao.json`, o hash de cada `.py` e do kernel e a biblioteca byte a byte, e guarda o zip em
 * `MP49_BAIXADOS/<navegador>/<motor>.zip`. Quem roda o pacote baixado é o passo seguinte do job
 * (`scripts/test-local-multiplayer.ts --baixados`), e não um pacote montado à parte.
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_DOWNLOAD_PORT ?? '5311')
const baixados = process.env.MP49_BAIXADOS
const fontes = process.env.MP49_FONTES
interface Jogo {
  motor: string
  bancada: string
  modelo: string
  modo: string
  nome: string
  fonte: string
}
let root: string, server: PreviewServer
let configuration: string, distribution: string
let jogos: Jogo[] = []
/** O `versao.json` do lançamento atual (`localPackageVersion(currentRelease())`), pelo fontes.ts. */
let lancamento: { versao: string; kernel: string; python: { minimo: string } } & Record<
  string,
  unknown
>
const esqueletos: Record<string, string> = {}

const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
const texto = (bytes: Uint8Array | undefined) => new TextDecoder().decode(bytes)

test.beforeAll(async () => {
  test.setTimeout(300_000)
  if (!baixados || !fontes) throw new Error('Defina MP49_BAIXADOS e MP49_FONTES.')
  const preparados = JSON.parse(await readFile(fontes, 'utf8'))
  jogos = preparados.jogos
  lancamento = preparados.lancamento
  const respostas = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    ...jogos.map((jogo) => fetch(`${probe}/project/${jogo.modelo}`)),
  ])
  for (const resposta of respostas) expect(resposta.ok).toBe(true)
  const corpos = await Promise.all(respostas.map((r) => r.text()))
  configuration = corpos[0] ?? ''
  distribution = corpos[1] ?? ''
  for (const [i, jogo] of jogos.entries()) esqueletos[jogo.motor] = corpos[i + 2] ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-baixar-fonte-'))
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
    // Os cabeçalhos do editor clássico (`/estudio`), como na bancada do laboratório: COOP
    // same-origin, sem COEP (o Firefox não tem iframe `credentialless` para o quadro do Python).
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
    basename(root).startsWith('sz-baixar-fonte-')
  )
    await rm(root, { recursive: true, force: true })
})

async function abrirEditor(page: Page, jogo: Jogo, erros: string[]) {
  page.on('pageerror', (erro) => erros.push(String(erro)))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(esqueletos[jogo.motor]!)))
  await page.route('**/jogo.json', (route) => route.fulfill(json(JSON.stringify(jogo))))
  await page.goto(`http://127.0.0.1:${benchPort}/?motor=${jogo.bancada}`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await expect(page.getByRole('button', { name: 'Mais opções', exact: true })).toBeVisible({
    timeout: 60_000,
  })
}

/** O zip conferido como quem baixou: o jogo, as regras, o kernel e a biblioteca. */
function conferirPacote(arquivos: Record<string, Uint8Array>, jogo: Jogo) {
  const partida = JSON.parse(texto(arquivos['sistemazero_multiplayer/partida.json']))
  expect(partida.formato).toBe(1)
  expect(partida.motor).toBe(jogo.motor)
  expect(partida.entrada).toBe('main.py')
  // As regras que o editor compilou: o hash confere com o texto, e o modo é o do projeto.
  expect(sha256(partida.regras.texto)).toBe(partida.regras.sha256)
  expect(JSON.parse(partida.regras.texto).mode).toBe(jogo.modo)
  // O kernel: o qualificado deste lançamento, no nome, no partida.json, no versao.json e nos bytes.
  expect(partida.kernel.sha256).toBe(COMMITTED_KERNEL_HASH)
  expect(lancamento.kernel).toBe(COMMITTED_KERNEL_HASH)
  const kernel =
    arquivos[`sistemazero_multiplayer/kernel/multiplayer_sim-${COMMITTED_KERNEL_HASH}.wasm`]
  expect(kernel, 'o kernel no zip').toBeDefined()
  expect(sha256(kernel!)).toBe(COMMITTED_KERNEL_HASH)
  // A identidade do lançamento (versão, protocolo, kernel, Python mínimo e sistemas testados).
  expect(JSON.parse(texto(arquivos['sistemazero_multiplayer/versao.json']))).toEqual(lancamento)
  // A fonte da criança é a do editor, e cada .py do zip tem o hash guardado no partida.json.
  expect(texto(arquivos['main.py']).replaceAll('\r\n', '\n')).toBe(jogo.fonte)
  const fontes = new Map<string, string>(
    partida.fontes.map((f: { caminho: string; sha256: string }) => [f.caminho, f.sha256]),
  )
  for (const [caminho, esperado] of fontes) {
    expect(arquivos[caminho], `${caminho} no zip`).toBeDefined()
    expect(sha256(arquivos[caminho]!), caminho).toBe(esperado)
  }
  const biblioteca = new Set(Object.keys(MULTIPLAYER_PYTHON_PACKAGE_FILES))
  for (const caminho of Object.keys(arquivos))
    if (caminho.endsWith('.py') && !biblioteca.has(caminho))
      expect(fontes.has(caminho), `${caminho} sem hash no partida.json`).toBe(true)
  // A biblioteca da rede de casa é a do lançamento, byte a byte.
  for (const [caminho, conteudo] of Object.entries(MULTIPLAYER_PYTHON_PACKAGE_FILES))
    expect(texto(arquivos[caminho]), caminho).toBe(conteudo)
  // O manifesto da exportação diz o que veio junto: o pacote da rede de casa deste jogo.
  const manifesto = JSON.parse(texto(arquivos['.sistemazero/export-manifest.json']))
  expect(manifesto.multiplayerLocal).toEqual({
    engine: jogo.motor,
    kernelSha256: COMMITTED_KERNEL_HASH,
    rulesSha256: partida.regras.sha256,
    minimumPlayers: partida.minimoDeJogadores,
    maximumPlayers: 4,
    requirementsPath: 'requisitos-multiplayer.txt',
    server: 'servidor_da_sala.py',
    launcher: 'jogar_em_rede.py',
    network: 'home-lan-only',
  })
  const leiaMe = texto(arquivos['LEIA-ME-Sistema-Zero.txt'])
  expect(leiaMe).toContain('python servidor_da_sala.py')
  expect(leiaMe).toContain('python jogar_em_rede.py')
  expect(leiaMe).toContain('--require-hashes -r requisitos-multiplayer.txt')
  if (jogo.motor === 'python-pgzero') expect(arquivos['images/nave.png']).toBeDefined()
  // Nenhum endereço da página que baixou (nem de plataforma nenhuma) foi junto.
  for (const [caminho, bytes] of Object.entries(arquivos)) {
    if (caminho.endsWith('.wasm') || caminho.endsWith('.png')) continue
    expect(texto(bytes), caminho).not.toContain(`127.0.0.1:${benchPort}`)
    expect(texto(bytes), caminho).not.toContain(probe)
  }
  return {
    regrasSha256: partida.regras.sha256,
    kernelSha256: partida.kernel.sha256,
    arquivos: Object.keys(arquivos).length,
  }
}

test.describe('Baixar o código de um jogo Python com o Multiplayer', () => {
  for (const motor of [
    'python-turtle',
    'python-pgzero',
    'python-pygame',
    'python-raylib-2d',
    'python-raylib-3d',
  ])
    test(`${motor}: o zip baixado leva o pacote da rede de casa`, async ({ page, browserName }) => {
      test.setTimeout(300_000)
      const jogo = jogos.find((j) => j.motor === motor)
      if (!jogo) throw new Error(`Sem o jogo do ${motor} em ${fontes}`)
      const erros: string[] = []
      await abrirEditor(page, jogo, erros)
      await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
      const baixando = page.waitForEvent('download', { timeout: 240_000 })
      await page.getByRole('menuitem', { name: 'Baixar o código', exact: true }).click()
      const download = await baixando
      expect(download.suggestedFilename()).toBe(`${jogo.nome}.zip`)
      const caminho = await download.path()
      if (!caminho) throw new Error('O download não chegou ao disco.')
      const bytes = new Uint8Array(await readFile(caminho))
      // Fonte + biblioteca + kernel (o .wasm tem mais de 1 MB); um zip vazio ou truncado reprova.
      expect(bytes.byteLength).toBeGreaterThan(1_000_000)
      expect(bytes.byteLength).toBeLessThan(64 * 1024 * 1024)
      // Nenhum aviso de "o pacote não foi incluído" (a fonte sairia sem a rede de casa).
      await expect(
        page.getByText('O pacote para jogar em rede de casa não foi incluído'),
      ).toHaveCount(0)
      const resumo = conferirPacote(unzipSync(bytes), jogo)
      const destino = join(baixados!, browserName, `${motor}.zip`)
      await mkdir(dirname(destino), { recursive: true })
      await download.saveAs(destino)
      expect(sha256(new Uint8Array(await readFile(destino)))).toBe(sha256(bytes))
      await writeFile(
        join(baixados!, browserName, `${motor}.json`),
        `${JSON.stringify({ navegador: browserName, motor, modo: jogo.modo, arquivo: download.suggestedFilename(), bytes: bytes.byteLength, sha256: sha256(bytes), ...resumo }, null, 2)}\n`,
      )
      expect(erros).toEqual([])
    })
})
