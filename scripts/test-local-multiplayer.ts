/**
 * MP-49: o pacote local do "Baixar fonte" nos cinco motores Python e nos três modos, de ponta a
 * ponta, como uma família faria em casa:
 *
 * 1. a exportação REAL do Estúdio (regras compiladas pela plataforma, kernel qualificado) numa pasta;
 * 2. um ambiente Python por motor, instalado SÓ pelos comandos do LEIA-ME, com wheels
 *    (`--only-binary=:all:`): wasmtime com hashes e a biblioteca gráfica do motor;
 * 3. `servidor_da_sala.py` aberto na rede (o endereço que ele mostra), quatro computadores com
 *    `jogar_em_rede.py` rodando o jogo de verdade e um quinto recusado;
 * 4. cada computador confere que viu os quatro personagens andarem, a vez passar pelos quatro
 *    (no modo por vez) e o placar compartilhado (no Turtle cooperativo).
 *
 * Uso: bun scripts/test-local-multiplayer.ts [--python <CPython 3.14.2>] [--motores a,b] [--modos x,y]
 *      [--relatorio <arquivo.json>]
 * Pygame Zero e pygame-ce rodam com o SDL sem janela; Turtle e Raylib precisam de tela (no Linux,
 * `xvfb-run`). Nada aqui é pulado: faltar uma biblioteca ou uma tela reprova.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { deflateSync } from 'node:zlib'
import type { PythonMultiplayerEngineId } from '../packages/studio/src/export/pythonMultiplayerLocal'
import { MODOS, MOTORES, type Modo, montarEnsaio } from './multiplayer/pacote-local'
import { programaDoEnsaio } from './multiplayer/pacote-local-programas'

const argumento = (nome: string) => {
  const indice = process.argv.indexOf(`--${nome}`)
  return indice >= 0 ? process.argv[indice + 1] : undefined
}
const python = argumento('python') ?? process.env.STUDIO_MULTIPLAYER_PYTHON ?? 'python'
const motores = (argumento('motores')?.split(',') ?? MOTORES) as PythonMultiplayerEngineId[]
const modos = (argumento('modos')?.split(',') ?? MODOS) as Modo[]
const trabalho = resolve(argumento('pasta') ?? join(tmpdir(), `sz-mp49-${process.pid}`))
const windows = process.platform === 'win32'
mkdirSync(trabalho, { recursive: true })

function executavel(venv: string) {
  return windows ? join(venv, 'Scripts', 'python.exe') : join(venv, 'bin', 'python')
}

function rodar(comando: string, args: string[], cwd: string) {
  const resultado = spawnSync(comando, args, { cwd, stdio: 'inherit', timeout: 600_000 })
  if (resultado.status !== 0) throw new Error(`Falhou: ${comando} ${args.join(' ')}`)
}

/** O ambiente do motor, montado só com os comandos que o LEIA-ME manda (mais --only-binary). */
function ambiente(motor: PythonMultiplayerEngineId, pasta: string): string {
  const venv = join(trabalho, `venv-${motor}`)
  const py = executavel(venv)
  if (existsSync(py)) return py
  rodar(python, ['-m', 'venv', venv], pasta)
  const pip = (...args: string[]) =>
    rodar(
      py,
      ['-m', 'pip', 'install', '--disable-pip-version-check', '--only-binary=:all:', ...args],
      pasta,
    )
  pip('--require-hashes', '-r', 'requisitos-multiplayer.txt')
  if (motor === 'python-pgzero') {
    pip('-r', 'requisitos-pygame-zero.txt')
    pip('--no-deps', 'pgzero==1.2.1')
  } else if (motor === 'python-pygame') pip('-r', 'requisitos-pygame-ce.txt')
  else if (motor === 'python-raylib-2d' || motor === 'python-raylib-3d')
    pip('-r', 'requisitos-raylib.txt')
  return py
}

/** Um PNG de verdade (16 x 16, verde) para o Actor do Pygame Zero (`images/nave.png`). */
function pngDaNave(): Uint8Array {
  const crc = (dados: Uint8Array) => {
    let c = ~0
    for (const byte of dados) {
      c ^= byte
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
    }
    return ~c >>> 0
  }
  const pedaco = (tipo: string, dados: Uint8Array) => {
    const corpo = new Uint8Array(4 + dados.length)
    corpo.set(new TextEncoder().encode(tipo))
    corpo.set(dados, 4)
    const saida = new Uint8Array(12 + dados.length)
    const vista = new DataView(saida.buffer)
    vista.setUint32(0, dados.length)
    saida.set(corpo, 4)
    vista.setUint32(8 + dados.length, crc(corpo))
    return saida
  }
  const cabecalho = new Uint8Array(13)
  const dv = new DataView(cabecalho.buffer)
  dv.setUint32(0, 16)
  dv.setUint32(4, 16)
  cabecalho.set([8, 6, 0, 0, 0], 8)
  const linhas = new Uint8Array(16 * (1 + 16 * 4))
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) linhas.set([15, 118, 110, 255], y * 65 + 1 + x * 4)
  const partes = [
    Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pedaco('IHDR', cabecalho),
    pedaco('IDAT', deflateSync(linhas)),
    pedaco('IEND', new Uint8Array()),
  ]
  return Uint8Array.from(partes.flatMap((parte) => [...parte]))
}

interface Processo {
  /** De qual ensaio e qual papel (ex.: `python-pgzero · turn-based · computador 2`). */
  rotulo: string
  filho: ChildProcess
  saida: string
  encerrado: boolean
  /** Como terminou: o código de saída, ou o sinal que o matou (fora do Windows). */
  codigo: number | null
  sinal: NodeJS.Signals | null
  fim: Promise<number | null>
}

/** Como o processo terminou, para a mensagem de erro (código, sinal, falha nativa do Windows). */
function comoTerminou(processo: Processo): string {
  if (processo.sinal) return `morto pelo sinal ${processo.sinal}`
  const codigo = processo.codigo
  if (codigo === null) return 'sem código de saída'
  // Exceção nativa do Windows (ex.: 0xC0000005, acesso inválido à memória).
  if (codigo >= 0xc0000000) return `código ${codigo} (0x${codigo.toString(16).toUpperCase()})`
  return `código ${codigo}`
}

function iniciar(
  rotulo: string,
  py: string,
  args: string[],
  cwd: string,
  env: Record<string, string>,
): Processo {
  const filho = spawn(py, ['-X', 'utf8', ...args], {
    cwd,
    // PYTHONFAULTHANDLER: uma falha nativa (biblioteca gráfica, wasmtime) escreve a pilha de cada
    // thread antes de o processo morrer, em vez de sumir sem nenhuma linha.
    env: { ...process.env, ...env, PYTHONUNBUFFERED: '1', PYTHONFAULTHANDLER: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
    // Um grupo próprio: encerrar leva junto o jogo que o jogar_em_rede.py abriu.
    detached: !windows,
  })
  const processo: Processo = {
    rotulo,
    filho,
    saida: '',
    encerrado: false,
    codigo: null,
    sinal: null,
    // O relatório pode estar no último trecho de stdout quando o processo termina.
    fim: new Promise((ok) => {
      filho.once('close', (codigo, sinal) => {
        processo.codigo = codigo
        processo.sinal = sinal
        processo.encerrado = true
        ok(codigo)
      })
    }),
  }
  filho.stdout!.on('data', (parte) => {
    processo.saida += String(parte)
  })
  filho.stderr!.on('data', (parte) => {
    processo.saida += String(parte)
  })
  return processo
}

/** Encerra o processo e os filhos dele (o jogo que o jogar_em_rede.py abre). */
function encerrar(processo: Processo) {
  const pid = processo.filho.pid
  if (pid === undefined || processo.filho.exitCode !== null) return
  if (windows) spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' })
  else
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      processo.filho.kill('SIGKILL')
    }
}

async function esperar<T>(condicao: () => T | undefined | false, tempo: number, motivo: string) {
  const limite = Date.now() + tempo
  while (Date.now() < limite) {
    const valor = condicao()
    if (valor) return valor
    await Bun.sleep(100)
  }
  throw new Error(`Tempo esgotado: ${motivo}`)
}

async function comPrazo(processo: Processo, tempo: number, nome: string) {
  let alarme: ReturnType<typeof setTimeout> | undefined
  const prazo = new Promise<'prazo'>((resolver) => {
    alarme = setTimeout(() => resolver('prazo'), tempo)
  })
  const codigo = await Promise.race([processo.fim, prazo]).finally(() => clearTimeout(alarme))
  if (codigo === 'prazo') {
    encerrar(processo)
    throw new Error(`${nome} não terminou em ${tempo / 1000} s.\n${processo.saida}`)
  }
  return codigo
}

interface Resultado {
  motor: string
  modo: string
  relatorios: unknown[]
  quinto: string
  segundos: number
}
const resultados: Resultado[] = []
const falhas: { motor: string; modo: string; erro: string }[] = []
const visual: Record<string, string> = {
  SDL_VIDEODRIVER: 'dummy',
  SDL_AUDIODRIVER: 'dummy',
}

/**
 * Raylib onde não há OpenGL (runners macOS do GitHub, sem placa de vídeo: o GLFW do raylib exige
 * OpenGL acelerado no macOS). Caminho qualificado, explícito no relatório: a exportação e o venv
 * pelo LEIA-ME de verdade, e a porta do motor com o raylib real sem abrir janela
 * (`packages/multiplayer-python/testes/raylib_sem_janela.py`). Nunca vale para Linux e Windows.
 */
const raylibSemJanela = process.argv.includes('--raylib-sem-janela')
const semJanela: { motor: string; saida: string }[] = []

/**
 * Um ensaio (motor e modo), sempre numa função própria. No corpo do laço do módulo (código que
 * roda uma vez), o JavaScriptCore do Bun 1.3.11 tratou as variáveis do bloco de cada volta como
 * de um escopo só: a conferência de lotação de um ensaio leu o `clientes` (e até a função inteira)
 * de um ensaio ANTERIOR, cujos computadores já tinham terminado a partida com código 0, e
 * reprovou com "saiu antes do teste de lotação" (CI de 25/12/2026, com pid e rótulo de cada
 * processo: o computador acusado era de outro ensaio). Numa função, cada chamada tem o seu
 * escopo, e o JIT não pode supor um escopo único.
 */
async function ensaiar(motor: PythonMultiplayerEngineId, modo: Modo) {
  const inicio = Date.now()
  const pasta = join(trabalho, `${motor}-${modo}`)
  console.log(`\n=== ${motor} · ${modo} ===`)
  await montarEnsaio({ motor, modo, programa: programaDoEnsaio(motor, modo), destino: pasta })
  if (motor === 'python-pgzero') {
    mkdirSync(join(pasta, 'images'), { recursive: true })
    writeFileSync(join(pasta, 'images', 'nave.png'), pngDaNave())
  }
  const py = ambiente(motor, pasta)
  const env = motor === 'python-pgzero' || motor === 'python-pygame' ? visual : {}
  const servidor = iniciar(
    `${motor} · ${modo} · servidor`,
    py,
    ['servidor_da_sala.py', '--porta', '0', '--comecar-com', '4', '--anunciar'],
    pasta,
    env,
  )
  const clientes: Processo[] = []
  try {
    const endereco = await esperar(
      () => /\{"sala": "([^"]+)"\}/.exec(servidor.saida)?.[1],
      30_000,
      `o endereço da sala\n${servidor.saida}`,
    )
    if (!/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.)/.test(endereco))
      throw new Error(`A sala mostrou um endereço fora da rede de casa: ${endereco}`)
    for (let i = 0; i < 4; i++)
      clientes.push(
        iniciar(
          `${motor} · ${modo} · computador ${i + 1}`,
          py,
          ['jogar_em_rede.py', endereco],
          pasta,
          env,
        ),
      )
    // No Windows a ordem em que o Python abre as janelas varia. Antes de tentar a quinta
    // entrada, confira os quatro recibos desta partida, além do anúncio do servidor.
    await esperar(
      () => {
        const vagas = clientes.map((cliente, indice) => {
          if (cliente.encerrado)
            throw new Error(
              `O computador ${indice + 1} saiu antes do teste de lotação (${comoTerminou(cliente)}).\n` +
                `Processo: ${cliente.rotulo}, pid ${cliente.filho.pid}; este ensaio: ${motor} · ${modo}, ` +
                `computadores ${clientes.map((c) => c.filho.pid).join(', ')}.\n` +
                `Saída dele:\n${cliente.saida}\nServidor (${servidor.rotulo}):\n${servidor.saida}`,
            )
          return /entrou na sala como jogador ([1-4])\./.exec(cliente.saida)?.[1]
        })
        return (
          vagas.sort().join() === '1,2,3,4' &&
          servidor.saida.includes('Rodada 1 começou com 4 jogadores')
        )
      },
      60_000,
      'as quatro vagas confirmadas pelos computadores e pelo servidor',
    )
    const quinto = iniciar(
      `${motor} · ${modo} · quinto`,
      py,
      ['jogar_em_rede.py', endereco],
      pasta,
      env,
    )
    const codigoDoQuinto = await comPrazo(quinto, 30_000, 'o quinto computador')
    if (codigoDoQuinto !== 2 || !quinto.saida.includes('A sala já tem quatro pessoas'))
      throw new Error(`O quinto não recebeu a recusa clara (${codigoDoQuinto}):\n${quinto.saida}`)
    const relatorios = []
    for (const [indice, cliente] of clientes.entries()) {
      const codigo = await comPrazo(cliente, 120_000, `o computador ${indice + 1}`)
      const linha = /RELATORIO (\{.*\})/.exec(cliente.saida)?.[1]
      if (codigo !== 0 || !linha)
        throw new Error(`O computador ${indice + 1} terminou com ${codigo}:\n${cliente.saida}`)
      const relatorio = JSON.parse(linha) as {
        ok: boolean
        vaga: number
        comecou: number
        movidos: number[]
        vezes: number[]
        contador: number | null
      }
      if (!relatorio.ok || relatorio.comecou !== 1 || relatorio.movidos.join() !== '1,2,3,4')
        throw new Error(
          `O computador ${indice + 1} não viu a partida inteira: ${linha}\n${cliente.saida}`,
        )
      if (modo === 'turn-based' && relatorio.vezes.join() !== '1,2,3,4')
        throw new Error(`A vez não passou pelos quatro: ${linha}`)
      relatorios.push(relatorio)
    }
    const vagas = relatorios.map((r) => r.vaga).sort()
    if (vagas.join() !== '1,2,3,4') throw new Error(`Vagas repetidas: ${vagas.join()}`)
    servidor.filho.stdin!.write('s\n')
    const codigoDoServidor = await comPrazo(servidor, 20_000, 'o servidor')
    if (codigoDoServidor !== 0)
      throw new Error(`O servidor terminou com ${codigoDoServidor}:\n${servidor.saida}`)
    resultados.push({
      motor,
      modo,
      relatorios,
      quinto: quinto.saida.trim().split('\n').at(-1) ?? '',
      segundos: Math.round((Date.now() - inicio) / 1000),
    })
    console.log(`ok em ${Math.round((Date.now() - inicio) / 1000)} s`)
  } catch (erro) {
    for (const cliente of clientes) encerrar(cliente)
    encerrar(servidor)
    console.error(`Servidor:\n${servidor.saida}`)
    for (const [indice, cliente] of clientes.entries())
      console.error(
        `Computador ${indice + 1} (${cliente.rotulo}, pid ${cliente.filho.pid}):\n${cliente.saida}`,
      )
    // Os outros ensaios continuam: o relatório mostra todos e o fim reprova.
    console.error(erro)
    falhas.push({ motor, modo, erro: String(erro).slice(0, 2000) })
  }
}

for (const motor of motores) {
  if (raylibSemJanela && (motor === 'python-raylib-2d' || motor === 'python-raylib-3d')) {
    console.log(`\n=== ${motor} · sem janela ===`)
    const pasta = join(trabalho, `${motor}-sem-janela`)
    try {
      await montarEnsaio({ motor, modo: 'cooperative', programa: '', destino: pasta })
      const py = ambiente(motor, pasta)
      const prova = spawnSync(
        py,
        [
          '-I',
          '-B',
          '-X',
          'utf8',
          resolve(import.meta.dir, '../packages/multiplayer-python/testes/raylib_sem_janela.py'),
          motor === 'python-raylib-3d' ? '3d' : '2d',
        ],
        {
          cwd: pasta,
          env: { ...process.env, SZ_MP_ENSAIO: pasta },
          encoding: 'utf8',
          timeout: 120_000,
        },
      )
      const saida = `${prova.stdout}${prova.stderr}`
      if (prova.status !== 0 || !saida.includes('RAYLIB SEM JANELA OK'))
        throw new Error(`A porta do Raylib sem janela falhou (${prova.status}):\n${saida}`)
      semJanela.push({ motor, saida: saida.trim().split('\n').at(-1) ?? '' })
      console.log('ok sem janela')
    } catch (erro) {
      console.error(erro)
      falhas.push({ motor, modo: 'sem-janela', erro: String(erro).slice(0, 2000) })
    }
    continue
  }
  for (const modo of modos) await ensaiar(motor, modo)
}

const saida = argumento('relatorio')
const resumo = {
  plataforma: process.platform,
  arquitetura: process.arch,
  python: spawnSync(python, ['-c', 'import sys; print(sys.version.split()[0])'], {
    encoding: 'utf8',
  }).stdout.trim(),
  resultados,
  raylibSemJanela: raylibSemJanela ? semJanela : null,
  falhas,
}
if (saida) writeFileSync(saida, `${JSON.stringify(resumo, null, 2)}\n`)
if (falhas.length) {
  console.error(JSON.stringify({ ok: false, falhas: falhas.map((f) => `${f.motor} ${f.modo}`) }))
  process.exit(1)
}
console.log(JSON.stringify({ ok: true, ensaios: resultados.length }))
