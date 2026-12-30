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
 *
 * Com `--baixados <pasta>` (MP-49 simulado), em vez de montar a exportação, roda os zips que o botão
 * "Baixar o código" entregou no navegador (`<pasta>/<navegador>/<motor>.zip`, do spec
 * `e2e-runtime/python-multiplayer-download.spec.ts`), cada um no modo das regras que ele leva.
 * `--navegadores a,b` filtra; `--jogadores 2` abre a sala com dois (sem o teste do quinto);
 * `--quadros <pasta>` pede a cada janela um quadro capturado; `--gl-por-software-mac` põe no
 * ambiente do jogo o OpenGL por software da Apple (runners macOS sem placa de vídeo,
 * `packages/multiplayer-python/testes/mac_gl_por_software.py`).
 * Pygame Zero e pygame-ce rodam com o SDL sem janela; Turtle e Raylib precisam de tela (no Linux,
 * `xvfb-run`). Nada aqui é pulado: faltar uma biblioteca ou uma tela reprova.
 *
 * MP-51: com `--baixados <pasta> --exemplos`, os zips são os exemplos de referência Python que o
 * e2e baixou pelo "Baixar o código" (`<pasta>/<navegador>/<exemplo>.zip`, do spec
 * `e2e-runtime/python-multiplayer-reference-examples.spec.ts`). Cada computador joga o exemplo com
 * o plano dele (`scripts/multiplayer/exemplos-de-referencia.ts`): o módulo do ensaio
 * (`packages/multiplayer-python/testes/ensaio_exemplo.py`, só no venv do ensaio) faz as vezes das
 * mãos (as setas na porta do motor e as teclas do exemplo na biblioteca gráfica), e o fim confere,
 * nos quatro computadores, a mesma decisão da sala e o resultado que o exemplo promete. Todo
 * exemplo Python do catálogo precisa ter o seu zip em cada navegador escolhido.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { deflateSync } from 'node:zlib'
import type { PythonMultiplayerEngineId } from '../packages/studio/src/export/pythonMultiplayerLocal'
import { PLANOS_DOS_EXEMPLOS, type PlanoDoExemplo } from './multiplayer/exemplos-de-referencia'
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
const baixados = argumento('baixados')
const navegadores = argumento('navegadores')?.split(',')
const jogadores = Number(argumento('jogadores') ?? '4')
if (![2, 3, 4].includes(jogadores)) throw new Error('--jogadores aceita 2, 3 ou 4.')
const quadros = argumento('quadros') ? resolve(argumento('quadros')!) : undefined
const glPorSoftwareMac = process.argv.includes('--gl-por-software-mac')
const exemplos = process.argv.includes('--exemplos')
if (exemplos && !argumento('baixados'))
  throw new Error('--exemplos joga os zips baixados: use junto com --baixados <pasta>.')
if (glPorSoftwareMac && process.platform !== 'darwin')
  throw new Error('--gl-por-software-mac só vale no macOS (o runner sem placa de vídeo).')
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
  // Só o ambiente do ensaio: o `.pth` carrega o módulo antes do jogo (também com `python -I`). O
  // pacote baixado não muda.
  const site = () =>
    spawnSync(py, ['-c', 'import sysconfig; print(sysconfig.get_path("purelib"))'], {
      encoding: 'utf8',
    }).stdout.trim()
  if (glPorSoftwareMac) {
    copyFileSync(
      resolve(import.meta.dir, '../packages/multiplayer-python/testes/mac_gl_por_software.py'),
      join(site(), 'mac_gl_por_software.py'),
    )
    writeFileSync(join(site(), 'sz_ensaio_gl_por_software.pth'), 'import mac_gl_por_software\n')
  }
  if (exemplos) {
    // MP-51: quem joga os exemplos. Só age com `SZ_ENSAIO_EXEMPLO` (o plano), dado aos computadores.
    copyFileSync(
      resolve(import.meta.dir, '../packages/multiplayer-python/testes/ensaio_exemplo.py'),
      join(site(), 'ensaio_exemplo.py'),
    )
    writeFileSync(join(site(), 'sz_ensaio_exemplo.pth'), 'import ensaio_exemplo\n')
  }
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
  navegador?: string
  zip?: string
  exemplo?: string
  relatorios: unknown[]
  quinto: string | null
  segundos: number
}
const esperadas = [1, 2, 3, 4].slice(0, jogadores)

/**
 * O zip baixado no navegador, aberto numa pasta como a família faria (nada a mais). O `zipfile` do
 * próprio Python abre (e recusa caminhos para fora da pasta); a raiz do monorepo não tem um leitor
 * de zip como dependência.
 */
function abrirZip(zip: string, destino: string) {
  rmSync(destino, { recursive: true, force: true })
  const r = spawnSync(python, ['-I', '-m', 'zipfile', '-e', zip, destino], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`Não abri ${zip}: ${r.stdout}${r.stderr}`)
}

/** O motor e o modo das regras que o editor compilou e pôs no zip (`partida.json`). */
function modoDoZip(zip: string): { motor: PythonMultiplayerEngineId; modo: Modo } {
  const r = spawnSync(
    python,
    [
      '-I',
      '-c',
      'import sys, zipfile; sys.stdout.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]).decode("utf-8"))',
      zip,
      'sistemazero_multiplayer/partida.json',
    ],
    { encoding: 'utf8' },
  )
  if (r.status !== 0) throw new Error(`Sem partida.json em ${zip}: ${r.stderr}`)
  const partida = JSON.parse(r.stdout)
  return { motor: partida.motor, modo: JSON.parse(partida.regras.texto).mode }
}
/** O que a sala decidiu, como cada computador viu no fim (`ensaio_exemplo.py`). */
interface DecisaoDaSala {
  tick: number
  fase: string
  terminou: boolean
  vencedor: number | null
  vez: number | null
  globais: Record<string, unknown>
  equipes: Record<string, number>
  metas: Record<string, [number, boolean]>
  pontos: Record<string, Record<string, unknown>>
}

/**
 * MP-51: os quatro computadores viram a MESMA decisão da sala, e ela é a que o exemplo promete
 * com o plano jogado: a meta da turma completa (cooperação e desenho), quem chega exatamente no
 * alvo vence (turnos: todos somam 1, então vence a vaga da última soma), o Jogador 2 vence a
 * bandeira e a corrida depois de o Jogador 1 pedir longe, o Jogador 1 vence a coleta com os pontos
 * dele (o 2 tem o seu) e, no híbrido, a equipe do Jogador 2 junta as estrelas.
 */
function conferirExemplo(
  plano: PlanoDoExemplo,
  relatorios: readonly { exemplo?: string; final?: DecisaoDaSala; vaga: number }[],
) {
  const decisoes = relatorios.map((relatorio) => {
    if (relatorio.exemplo !== plano.id || !relatorio.final)
      throw new Error(`O computador ${relatorio.vaga} não jogou ${plano.id}: ${relatorio.exemplo}`)
    return relatorio.final
  })
  // Quem fecha o jogo por último pode já não ver os que saíram: os pontos de cada um se comparam
  // só entre as vagas que todos os computadores ainda viam no fim, e a vez fica de fora (com a
  // rodada encerrada, a saída de quem tinha a vez passa a vez adiante; não é decisão da partida).
  const vistas = decisoes.map((decisao) => Object.keys(decisao.pontos))
  const emTodos = (vistas[0] ?? []).filter((vaga) => vistas.every((vista) => vista.includes(vaga)))
  const finais = decisoes.map(({ tick: _tick, vez: _vez, pontos, ...decisao }) =>
    JSON.stringify({
      ...decisao,
      pontos: Object.fromEntries(emTodos.map((vaga) => [vaga, pontos[vaga]])),
    }),
  )
  if (new Set(finais).size !== 1)
    throw new Error(`Os computadores viram decisões diferentes da sala:\n${finais.join('\n')}`)
  const fim = decisoes[0]
  if (!fim) throw new Error(`${plano.id}: nenhum computador relatou a partida`)
  const jogadores = relatorios.length
  const erro = (motivo: string) =>
    new Error(`${plano.id}: ${motivo}. A sala decidiu: ${JSON.stringify(fim)}`)
  if (!fim.terminou) throw erro('a rodada não terminou')
  const meta = fim.metas.meta
  switch (plano.tipo) {
    case 'cooperacao':
    case 'desenho': {
      const total = plano.tipo === 'cooperacao' ? plano.itens.length : plano.marcas
      if (fim.vencedor !== null || !meta || meta[0] !== total || meta[1] !== true)
        throw erro(`a turma não completou a meta de ${total} junta`)
      break
    }
    case 'turnos': {
      const ultima = ((plano.alvo - 1) % jogadores) + 1
      if (fim.globais.total !== plano.alvo || fim.vencedor !== ultima)
        throw erro(`o total não parou em ${plano.alvo} com a vitória do Jogador ${ultima}`)
      break
    }
    case 'bandeira':
    case 'corrida':
      if (fim.vencedor !== 2) throw erro('o Jogador 2 não venceu')
      break
    case 'coleta':
      if (
        fim.vencedor !== 1 ||
        fim.pontos['1']?.pontos !== plano.paraVencer ||
        fim.pontos['2']?.pontos !== 1
      )
        throw erro(`o Jogador 1 não venceu com ${plano.paraVencer} e o 2 com 1`)
      break
    case 'hibrido': {
      const [primeira, segunda] = plano.equipes
      if (
        fim.vencedor !== 2 ||
        fim.equipes[segunda!] !== plano.paraVencer ||
        fim.equipes[primeira!] !== 0
      )
        throw erro(`a equipe ${segunda} não venceu com ${plano.paraVencer} estrelas`)
      break
    }
  }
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
async function ensaiar(
  motor: PythonMultiplayerEngineId,
  modo: Modo,
  origem: { navegador: string; zip: string } | null = null,
  plano: PlanoDoExemplo | null = null,
) {
  const inicio = Date.now()
  const nome = origem ? `${origem.navegador}-${plano ? plano.arquivo : motor}` : `${motor}-${modo}`
  const pasta = join(trabalho, nome)
  console.log(
    `\n=== ${origem ? `${origem.navegador} · ` : ''}${plano ? `${plano.id} · ` : ''}${motor} · ${modo} ===`,
  )
  if (origem) abrirZip(origem.zip, pasta)
  else {
    await montarEnsaio({ motor, modo, programa: programaDoEnsaio(motor, modo), destino: pasta })
    if (motor === 'python-pgzero') {
      mkdirSync(join(pasta, 'images'), { recursive: true })
      writeFileSync(join(pasta, 'images', 'nave.png'), pngDaNave())
    }
  }
  const py = ambiente(motor, pasta)
  const env: Record<string, string> =
    motor === 'python-pgzero' || motor === 'python-pygame' ? { ...visual } : {}
  if (quadros) {
    const pastaDosQuadros = join(quadros, nome)
    rmSync(pastaDosQuadros, { recursive: true, force: true })
    mkdirSync(pastaDosQuadros, { recursive: true })
    env.SZ_ENSAIO_QUADROS = pastaDosQuadros
  }
  // MP-51: o plano do exemplo, que o módulo do ensaio lê em cada computador (nunca no servidor).
  const jogo: Record<string, string> = { ...env }
  if (plano) {
    const arquivoDoPlano = join(trabalho, `${nome}.plano.json`)
    writeFileSync(arquivoDoPlano, `${JSON.stringify(plano)}\n`)
    jogo.SZ_ENSAIO_EXEMPLO = arquivoDoPlano
  }
  const servidor = iniciar(
    `${motor} · ${modo} · servidor`,
    py,
    ['servidor_da_sala.py', '--porta', '0', '--comecar-com', String(jogadores), '--anunciar'],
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
    for (let i = 0; i < jogadores; i++)
      clientes.push(
        iniciar(
          `${motor} · ${modo} · computador ${i + 1}`,
          py,
          ['jogar_em_rede.py', endereco],
          pasta,
          jogo,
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
          vagas.sort().join() === esperadas.join() &&
          servidor.saida.includes(`Rodada 1 começou com ${jogadores} jogadores`)
        )
      },
      60_000,
      `as ${jogadores} vagas confirmadas pelos computadores e pelo servidor`,
    )
    // A lotação só se prova com a sala cheia (quatro); com dois, um terceiro ainda entraria.
    let quinto: Processo | null = null
    if (jogadores === 4) {
      quinto = iniciar(
        `${motor} · ${modo} · quinto`,
        py,
        ['jogar_em_rede.py', endereco],
        pasta,
        jogo,
      )
      const codigoDoQuinto = await comPrazo(quinto, 30_000, 'o quinto computador')
      if (codigoDoQuinto !== 2 || !quinto.saida.includes('A sala já tem quatro pessoas'))
        throw new Error(`O quinto não recebeu a recusa clara (${codigoDoQuinto}):\n${quinto.saida}`)
    }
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
        capturado: {
          arquivo: string
          largura: number
          altura: number
          pixels_do_personagem: number
          janela: boolean
        } | null
        exemplo?: string
        final?: DecisaoDaSala
      }
      if (!relatorio.ok || relatorio.comecou !== 1 || relatorio.movidos.join() !== esperadas.join())
        throw new Error(
          `O computador ${indice + 1} não viu a partida inteira: ${linha}\n${cliente.saida}`,
        )
      if (modo === 'turn-based' && relatorio.vezes.join() !== esperadas.join())
        throw new Error(`A vez não passou por todos: ${linha}`)
      if (quadros) {
        // O quadro da janela de verdade: o arquivo existe e o desenho da criança está nele.
        const quadro = relatorio.capturado
        if (
          !quadro?.janela ||
          !existsSync(quadro.arquivo) ||
          quadro.largura < 320 ||
          quadro.pixels_do_personagem < 20
        )
          throw new Error(`O computador ${indice + 1} não guardou um quadro da janela: ${linha}`)
      }
      relatorios.push(relatorio)
    }
    const vagas = relatorios.map((r) => r.vaga).sort()
    if (vagas.join() !== esperadas.join()) throw new Error(`Vagas repetidas: ${vagas.join()}`)
    if (plano) conferirExemplo(plano, relatorios)
    servidor.filho.stdin!.write('s\n')
    const codigoDoServidor = await comPrazo(servidor, 20_000, 'o servidor')
    if (codigoDoServidor !== 0)
      throw new Error(`O servidor terminou com ${codigoDoServidor}:\n${servidor.saida}`)
    resultados.push({
      motor,
      modo,
      ...(origem ? { navegador: origem.navegador, zip: origem.zip } : {}),
      ...(plano ? { exemplo: plano.id } : {}),
      relatorios,
      quinto: quinto ? (quinto.saida.trim().split('\n').at(-1) ?? '') : null,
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

if (baixados) {
  // MP-49 simulado: os zips que o "Baixar o código" entregou nos navegadores.
  const achados = readdirSync(baixados, { withFileTypes: true })
    .filter((item) => item.isDirectory() && (!navegadores || navegadores.includes(item.name)))
    .flatMap((item) =>
      readdirSync(join(baixados, item.name))
        .filter((arquivo) => arquivo.endsWith('.zip'))
        .map((arquivo) => ({ navegador: item.name, zip: resolve(baixados, item.name, arquivo) })),
    )
    .map((origem) => ({ ...origem, ...modoDoZip(origem.zip) }))
    .filter((origem) => motores.includes(origem.motor))
  if (achados.length === 0) throw new Error(`Nenhum zip baixado em ${baixados}.`)
  if (exemplos) {
    // MP-51: cada zip é um exemplo do catálogo, pelo nome; e nenhum exemplo Python pode faltar.
    const planos = new Map(
      PLANOS_DOS_EXEMPLOS.filter((plano) => plano.linguagem === 'python').map((plano) => [
        plano.arquivo,
        plano,
      ]),
    )
    for (const navegador of new Set(achados.map((origem) => origem.navegador)))
      for (const plano of planos.values())
        if (
          motores.includes(plano.motor as PythonMultiplayerEngineId) &&
          !achados.some(
            (origem) =>
              origem.navegador === navegador && basename(origem.zip) === `${plano.arquivo}.zip`,
          )
        )
          falhas.push({ motor: plano.motor, modo: plano.id, erro: `sem o zip de ${navegador}` })
    for (const origem of achados) {
      const plano = planos.get(basename(origem.zip, '.zip'))
      if (!plano) {
        falhas.push({
          motor: origem.motor,
          modo: origem.modo,
          erro: `zip fora do catálogo: ${origem.zip}`,
        })
        continue
      }
      await ensaiar(origem.motor, origem.modo, origem, plano)
    }
  } else for (const origem of achados) await ensaiar(origem.motor, origem.modo, origem)
}
for (const motor of baixados ? [] : motores) {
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
  jogadores,
  glPorSoftwareMac,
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
