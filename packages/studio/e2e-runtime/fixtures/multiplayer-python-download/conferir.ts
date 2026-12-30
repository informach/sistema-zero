/**
 * A conferência do zip do "Baixar o código" de um jogo Python com o Multiplayer, como quem baixou
 * (MP-49): o `partida.json` (motor, entrada, regras com o hash, o modo do projeto e o kernel
 * qualificado), o kernel no zip, o `versao.json` do lançamento, o `main.py` do editor e o hash de
 * cada `.py`, a biblioteca da rede de casa byte a byte, o manifesto da exportação, o LEIA-ME e
 * nenhum endereço da página que baixou. Usada pelo spec da MP-49 e pelo dos exemplos de referência
 * da MP-51 (`python-multiplayer-reference-examples.spec.ts`).
 */
import { createHash } from 'node:crypto'
import { expect } from '@playwright/test'
import { COMMITTED_KERNEL_HASH } from '../../../../multiplayer-sim/src/committedKernel'
import { MULTIPLAYER_PYTHON_PACKAGE_FILES } from '../../../src/export/multiplayerPythonPackage.generated'

/** O jogo que o editor abriu: o motor, o modo das regras e o `main.py` que o zip tem que levar. */
export interface JogoBaixado {
  readonly motor: string
  readonly modo: string
  readonly fonte: string
}

export interface ContextoDoDownload {
  /** O `versao.json` do lançamento atual (`localPackageVersion(currentRelease())`). */
  readonly lancamento: Record<string, unknown>
  /** A porta da bancada e o endereço do servidor de provas: nenhum dos dois pode ir no zip. */
  readonly benchPort: number
  readonly probe: string
}

const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
const texto = (bytes: Uint8Array | undefined) => new TextDecoder().decode(bytes)

/** O zip conferido como quem baixou: o jogo, as regras, o kernel e a biblioteca. */
export function conferirPacote(
  arquivos: Record<string, Uint8Array>,
  jogo: JogoBaixado,
  { lancamento, benchPort, probe }: ContextoDoDownload,
) {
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
