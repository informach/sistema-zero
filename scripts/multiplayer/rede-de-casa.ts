/**
 * MP-49 (simulado): quatro computadores numa rede de casa SEM internet, com o pacote que o botão
 * "Baixar o código" do Estúdio entregou num navegador de verdade (job `multiplayer-baixar-fonte`).
 *
 * - Uma rede Docker própria e interna (`--internal`): nenhuma rota para fora. Cada contêiner prova
 *   que não alcança a internet (rota padrão, conexão e nome) antes da partida.
 * - Quatro contêineres são os quatro computadores. Cada um recebe a SUA cópia do pacote baixado e
 *   um Python 3.14.2 com as wheels que o LEIA-ME manda instalar (na imagem, antes de a rede de casa
 *   existir; dentro dela não há `pip`).
 * - O pc1 abre a sala (`servidor_da_sala.py`) e mostra o endereço da rede de casa; os quatro,
 *   inclusive o pc1, entram por esse endereço (`jogar_em_rede.py <ip>:<porta>`), nunca pelo
 *   127.0.0.1. A sala registra de que endereço veio cada entrada.
 * - No meio da partida, a rede do pc3 cai (`docker network disconnect`) e volta com o MESMO IP.
 *   O pc3 tem que voltar em poucos segundos depois que a rede volta (`VOLTA_MAXIMA_SEGUNDOS`): a
 *   biblioteca percebe o silêncio da sala e volta pela chave sem esperar o TCP (MP-58, 29/12).
 * - A sala registra o `publicHash` do kernel em cada tick; cada computador registra o hash que
 *   recalculou de cada estado que recebeu (`sistemazero_multiplayer/registro.py`). Tudo tem que
 *   bater, tick por tick, inclusive no pc3 depois da volta.
 *
 * Uso: bun scripts/multiplayer/rede-de-casa.ts --pacote <zip baixado> --pasta <trabalho>
 *      [--relatorio <arquivo.json>] [--python <python para abrir o zip>]
 * Precisa do Docker (Linux). Nada aqui é pulado: faltar o Docker, a internet sumir antes da
 * imagem ficar pronta ou qualquer hash diferente reprova.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const argumento = (nome: string) => {
  const indice = process.argv.indexOf(`--${nome}`)
  return indice >= 0 ? process.argv[indice + 1] : undefined
}
const zip = argumento('pacote')
const trabalho = resolve(argumento('pasta') ?? '.cache/multiplayer-rede-de-casa')
const saida = argumento('relatorio')
// Só para abrir o zip na máquina do ensaio (os computadores têm o Python da imagem).
const python = argumento('python') ?? 'python3'
if (!zip)
  throw new Error('Uso: bun scripts/multiplayer/rede-de-casa.ts --pacote <zip> --pasta <dir>')

const REDE = 'sz-mp49-casa'
const IMAGEM = 'sz-mp49-casa:ensaio'
const SUBREDE = '172.30.57'
const COMPUTADORES = [1, 2, 3, 4] as const
const QUEM_CAI = 3
const SEGUNDOS_SEM_REDE = 30
/**
 * Quanto o pc3 pode levar, no máximo, entre a rede voltar e o primeiro estado chegar de novo. A
 * biblioteca já está tentando voltar (o silêncio da sala é percebido em 3 s, bem antes dos 30 s
 * sem rede) e tenta a cada segundo. Medido no CI (run 52457367828): 0,77 s; antes desta mudança,
 * 22 a 23 s (o TCP retransmitindo). 3 s cobre a espera de 1 s entre tentativas mais uma tentativa
 * inteira de 2 s (a de uma rede que volta no meio dela), cerca de 4 vezes o medido.
 */
const VOLTA_MAXIMA_SEGUNDOS = 3
const ip = (pc: number) => `${SUBREDE}.${10 + pc}`
const nome = (pc: number) => `sz-mp49-pc${pc}`
// O Python qualificado (3.14.2), pela imagem oficial, fixada pelo digest.
const BASE =
  'python:3.14.2-slim@sha256:1a3c6dbfd2173971abba880c3cc2ec4643690901f6ad6742d0827bae6cefc925'
// Os motores que rodam sem janela no contêiner (o SDL sem tela), com os requisitos do LEIA-ME.
const REQUISITOS: Record<string, string[]> = {
  'python-pygame': ['requisitos-pygame-ce.txt'],
}

function docker(args: string[], opcoes: { aceitarFalha?: boolean } = {}) {
  const r = spawnSync('docker', args, { encoding: 'utf8', timeout: 900_000 })
  if (r.status !== 0 && !opcoes.aceitarFalha)
    throw new Error(`docker ${args.join(' ')} falhou (${r.status}):\n${r.stdout}${r.stderr}`)
  return { codigo: r.status, texto: `${r.stdout ?? ''}${r.stderr ?? ''}` }
}

interface Processo {
  rotulo: string
  filho: ChildProcess
  saida: string
  fim: Promise<number | null>
}

/** Um comando num computador (contêiner), com a saída guardada para o relatório. */
function exec(rotulo: string, pc: number, comando: string[], env: Record<string, string> = {}) {
  const variaveis = Object.entries({
    PYTHONUNBUFFERED: '1',
    PYTHONFAULTHANDLER: '1',
    ...env,
  }).flatMap(([chave, valor]) => ['-e', `${chave}=${valor}`])
  const filho = spawn(
    'docker',
    ['exec', '-i', '-w', '/casa/jogo', ...variaveis, nome(pc), ...comando],
    { stdio: ['pipe', 'pipe', 'pipe'] },
  )
  const processo: Processo = {
    rotulo,
    filho,
    saida: '',
    fim: new Promise((ok) => filho.once('close', (codigo) => ok(codigo))),
  }
  filho.stdout!.on('data', (parte) => {
    processo.saida += String(parte)
  })
  filho.stderr!.on('data', (parte) => {
    processo.saida += String(parte)
  })
  return processo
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

async function comPrazo(processo: Processo, tempo: number) {
  let alarme: ReturnType<typeof setTimeout> | undefined
  const prazo = new Promise<'prazo'>((ok) => {
    alarme = setTimeout(() => ok('prazo'), tempo)
  })
  const codigo = await Promise.race([processo.fim, prazo]).finally(() => clearTimeout(alarme))
  if (codigo === 'prazo')
    throw new Error(`${processo.rotulo} não terminou em ${tempo / 1000} s.\n${processo.saida}`)
  return codigo
}

function limpar() {
  for (const pc of COMPUTADORES) docker(['rm', '-f', nome(pc)], { aceitarFalha: true })
  docker(['network', 'rm', REDE], { aceitarFalha: true })
}

/** O zip baixado aberto numa pasta, como a família faria (o `zipfile` do Python, que recusa
 * caminhos para fora da pasta; a raiz do monorepo não tem leitor de zip como dependência). */
function abrir(destino: string) {
  rmSync(destino, { recursive: true, force: true })
  const r = spawnSync(python, ['-I', '-m', 'zipfile', '-e', zip!, destino], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`Não abri ${zip}: ${r.stdout}${r.stderr}`)
  return JSON.parse(
    readFileSync(join(destino, 'sistemazero_multiplayer/partida.json'), 'utf8'),
  ) as {
    motor: string
  }
}

interface Linha {
  tick: number
  hash: string
  t: number
  erro?: string
}

const lerLinhas = <T>(arquivo: string): T[] =>
  readFileSync(arquivo, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((linha) => JSON.parse(linha) as T)

/** A imagem de cada computador: o Python e as wheels do LEIA-ME, ANTES de a rede de casa existir. */
function montarImagem(pacote: string, motor: string) {
  const extras = REQUISITOS[motor]
  if (!extras) throw new Error(`A rede de casa roda um motor sem janela (pygame-ce), não ${motor}.`)
  const contexto = join(trabalho, 'imagem')
  rmSync(contexto, { recursive: true, force: true })
  mkdirSync(contexto, { recursive: true })
  for (const arquivo of ['requisitos-multiplayer.txt', ...extras])
    writeFileSync(join(contexto, arquivo), readFileSync(join(pacote, arquivo)))
  const pip =
    '/venv/bin/python -m pip install --timeout 45 --disable-pip-version-check --no-cache-dir --only-binary=:all:'
  writeFileSync(
    join(contexto, 'Dockerfile'),
    [
      `FROM ${BASE}`,
      'COPY requisitos-*.txt /requisitos/',
      // Os mesmos comandos do LEIA-ME: o wasmtime com hashes e a biblioteca gráfica do motor.
      [
        'RUN python -m venv /venv',
        `${pip} --require-hashes -r /requisitos/requisitos-multiplayer.txt`,
        ...extras.map((arquivo) => `${pip} -r /requisitos/${arquivo}`),
      ].join(' && '),
      'ENV SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy',
      'RUN mkdir -p /casa/jogo /casa/registro',
      '',
    ].join('\n'),
  )
  docker(['build', '--progress=plain', '-t', IMAGEM, contexto])
}

const PROVA_SEM_INTERNET = [
  'import socket',
  "rotas = [linha.split() for linha in open('/proc/net/route').read().splitlines()[1:]]",
  "assert not any(r[1] == '00000000' for r in rotas), 'rota padrão: ' + repr(rotas)",
  'for alvo in (("1.1.1.1", 443), ("8.8.8.8", 53), ("140.82.112.3", 443)):',
  '    try:',
  '        socket.create_connection(alvo, timeout=3).close()',
  '    except OSError:',
  '        continue',
  '    raise SystemExit("ALCANCOU " + alvo[0])',
  'try:',
  '    socket.getaddrinfo("github.com", 443)',
  'except OSError:',
  '    print("SEM INTERNET")',
  'else:',
  '    raise SystemExit("RESOLVEU github.com")',
].join('\n')

const relatorio: Record<string, unknown> = { pacote: zip }
let sala: Processo | undefined
let jogadores: Processo[] = []
let falha: unknown = null
limpar()
mkdirSync(trabalho, { recursive: true })
try {
  const pacote = join(trabalho, 'pacote')
  const partida = abrir(pacote)
  relatorio.motor = partida.motor
  montarImagem(pacote, partida.motor)

  docker(['network', 'create', '--internal', '--subnet', `${SUBREDE}.0/24`, REDE])
  for (const pc of COMPUTADORES) {
    docker([
      'create',
      '--name',
      nome(pc),
      '--hostname',
      `pc${pc}`,
      '--network',
      REDE,
      '--ip',
      ip(pc),
      IMAGEM,
      'sleep',
      'infinity',
    ])
    // A cópia do pacote de cada computador (nada compartilhado entre eles).
    docker(['cp', `${pacote}/.`, `${nome(pc)}:/casa/jogo`])
    docker(['start', nome(pc)])
    const prova = docker(['exec', nome(pc), '/venv/bin/python', '-c', PROVA_SEM_INTERNET], {
      aceitarFalha: true,
    })
    if (prova.codigo !== 0 || !prova.texto.includes('SEM INTERNET'))
      throw new Error(`O pc${pc} alcança a internet:\n${prova.texto}`)
  }
  relatorio.semInternet = COMPUTADORES.map((pc) => `pc${pc}`)

  sala = exec('sala (pc1)', 1, [
    '/venv/bin/python',
    '-X',
    'utf8',
    'servidor_da_sala.py',
    '--comecar-com',
    '4',
    '--anunciar',
    '--registro',
    '/casa/registro/sala.jsonl',
  ])
  const aberta = sala
  const endereco = await esperar(
    () => /\{"sala": "([^"]+)"\}/.exec(aberta.saida)?.[1],
    30_000,
    `o endereço da sala\n${aberta.saida}`,
  )
  // O endereço que a sala MOSTRA é o do pc1 na rede de casa (sem rota padrão: o nome do pc1).
  if (endereco !== `${ip(1)}:47900`)
    throw new Error(
      `A sala mostrou ${endereco}, e não o endereço do pc1 na rede de casa.\n${aberta.saida}`,
    )
  relatorio.endereco = endereco

  // O ensaio segue pelo menos 75 s: dá tempo de a rede do pc3 cair, voltar e a partida seguir.
  jogadores = COMPUTADORES.map((pc) =>
    exec(
      `pc${pc}`,
      pc,
      [
        '/venv/bin/python',
        '-X',
        'utf8',
        'jogar_em_rede.py',
        endereco,
        '--registro',
        `/casa/registro/pc${pc}.jsonl`,
      ],
      { SZ_ENSAIO_DURACAO: '75' },
    ),
  )
  await esperar(
    () => aberta.saida.includes('Rodada 1 começou com 4 jogadores'),
    90_000,
    `a rodada com os quatro\n${aberta.saida}\n${jogadores.map((j) => j.saida).join('\n')}`,
  )
  await Bun.sleep(10_000)
  const antesDeCair = Date.now()
  docker(['network', 'disconnect', REDE, nome(QUEM_CAI)])
  // A rede caiu em algum instante entre `antesDeCair` e `caiu`.
  const caiu = Date.now()
  await Bun.sleep(SEGUNDOS_SEM_REDE * 1000)
  // E voltou em algum instante entre `antesDeVoltar` e `voltou`.
  const antesDeVoltar = Date.now()
  docker(['network', 'connect', '--ip', ip(QUEM_CAI), REDE, nome(QUEM_CAI)])
  const voltou = Date.now()
  relatorio.queda = {
    computador: `pc${QUEM_CAI}`,
    segundosSemRede: Math.round((voltou - antesDeCair) / 1000),
    // Quanto cada comando do Docker levou (a incerteza de quando a rede caiu e voltou).
    desconectarMs: caiu - antesDeCair,
    conectarMs: voltou - antesDeVoltar,
  }

  const relatorios: { computador: string; vaga: number }[] = []
  for (const jogador of jogadores) {
    const codigo = await comPrazo(jogador, 240_000)
    const linha = /RELATORIO (\{.*\})/.exec(jogador.saida)?.[1]
    if (codigo !== 0 || !linha) throw new Error(`${jogador.rotulo} terminou com ${codigo}.`)
    const dados = JSON.parse(linha) as {
      ok: boolean
      vaga: number
      movidos: number[]
      comecou: number
    }
    if (!dados.ok || dados.comecou !== 1 || dados.movidos.join() !== '1,2,3,4')
      throw new Error(`${jogador.rotulo} não viu a partida inteira: ${linha}`)
    relatorios.push({ computador: jogador.rotulo, ...dados })
  }
  if (new Set(relatorios.map((r) => r.vaga)).size !== 4) throw new Error('Vagas repetidas.')
  aberta.filho.stdin!.write('s\n')
  if ((await comPrazo(aberta, 30_000)) !== 0) throw new Error('A sala terminou com erro.')
  relatorio.relatorios = relatorios

  // Os registros: o kernel na sala e o que cada computador recalculou do que recebeu.
  const registros = join(trabalho, 'registros')
  rmSync(registros, { recursive: true, force: true })
  mkdirSync(registros, { recursive: true })
  for (const pc of COMPUTADORES) docker(['cp', `${nome(pc)}:/casa/registro/.`, registros])

  const doKernel = new Map<number, string>()
  const entradas: { vaga: number; de: string }[] = []
  for (const item of lerLinhas<{ tick?: number; hash?: string; entrou?: number; de?: string }>(
    join(registros, 'sala.jsonl'),
  )) {
    if (item.entrou !== undefined) entradas.push({ vaga: item.entrou, de: String(item.de) })
    else if (item.tick !== undefined && item.hash) {
      if (doKernel.has(item.tick))
        throw new Error(`O tick ${item.tick} aparece duas vezes na sala.`)
      doKernel.set(item.tick, item.hash)
    }
  }
  // Ninguém entrou pelo 127.0.0.1: cada entrada veio do endereço de um computador da rede de casa.
  const daCasa = new Set(COMPUTADORES.map(ip))
  for (const entrada of entradas)
    if (!daCasa.has(entrada.de))
      throw new Error(`A sala recebeu uma entrada de ${entrada.de}, fora da rede de casa.`)
  const porComputador: Record<string, Record<string, unknown>> = {}
  const silencioDe = new Map<number, number>()
  const vistos: Map<number, string>[] = []
  for (const pc of COMPUTADORES) {
    const linhas = lerLinhas<Linha>(join(registros, `pc${pc}.jsonl`))
    const vista = new Map<number, string>()
    let maiorSilencio = 0
    for (const [i, linha] of linhas.entries()) {
      if (linha.erro) throw new Error(`pc${pc}: estado ilegível (${linha.erro}).`)
      const esperado = doKernel.get(linha.tick)
      if (!esperado)
        throw new Error(`pc${pc}: o tick ${linha.tick} não aparece no registro da sala.`)
      if (esperado !== linha.hash)
        throw new Error(
          `pc${pc}: no tick ${linha.tick} o estado recebido não é o do kernel (${linha.hash} ≠ ${esperado}).`,
        )
      vista.set(linha.tick, linha.hash)
      if (i > 0) maiorSilencio = Math.max(maiorSilencio, linha.t - linhas[i - 1]!.t)
    }
    vistos.push(vista)
    silencioDe.set(pc, maiorSilencio)
    const ticks = [...vista.keys()]
    porComputador[`pc${pc}`] = {
      vaga: relatorios.find((r) => r.computador === `pc${pc}`)?.vaga,
      ticks: vista.size,
      primeiro: Math.min(...ticks),
      ultimo: Math.max(...ticks),
      maiorSilencioSegundos: Math.round(maiorSilencio * 10) / 10,
      entradas: entradas.filter((e) => e.de === ip(pc)).length,
    }
    if (vista.size < 600) throw new Error(`pc${pc} viu só ${vista.size} ticks.`)
  }
  const comuns = [...vistos[0]!.keys()].filter((tick) => vistos.every((v) => v.has(tick)))
  if (comuns.length < 600) throw new Error(`Só ${comuns.length} ticks vistos pelos quatro.`)
  // O pc3 ficou sem rede de verdade (um silêncio do tamanho da queda), voltou e seguiu até o fim.
  const queda = porComputador[`pc${QUEM_CAI}`]!
  const ultimoDosOutros = Math.min(
    ...COMPUTADORES.filter((pc) => pc !== QUEM_CAI).map(
      (pc) => porComputador[`pc${pc}`]!.ultimo as number,
    ),
  )
  if ((queda.maiorSilencioSegundos as number) < SEGUNDOS_SEM_REDE - 10)
    throw new Error(
      `O pc${QUEM_CAI} não ficou sem estados na queda (${queda.maiorSilencioSegundos} s).`,
    )
  if ((queda.ultimo as number) < ultimoDosOutros - 90)
    throw new Error(`O pc${QUEM_CAI} não acompanhou a partida depois da volta.`)
  // A volta depois que a rede voltou, pelo lado de cima: o silêncio do pc3 começou no máximo
  // quando o `disconnect` terminou (`caiu`) e a rede só voltou depois de o `connect` começar
  // (`antesDeVoltar`). Do registro vale só a duração do silêncio (cada computador tem o seu relógio).
  const voltaSegundos = silencioDe.get(QUEM_CAI)! - (antesDeVoltar - caiu) / 1000
  relatorio.voltaDepoisDaRedeSegundos = Math.round(voltaSegundos * 1000) / 1000
  relatorio.voltaMaximaSegundos = VOLTA_MAXIMA_SEGUNDOS
  // O maior intervalo entre dois estados nos computadores que não caíram (o ritmo da sala).
  relatorio.maiorIntervaloSemQuedaSegundos = Math.max(
    ...COMPUTADORES.filter((pc) => pc !== QUEM_CAI).map((pc) => silencioDe.get(pc)!),
  )
  if (voltaSegundos > VOLTA_MAXIMA_SEGUNDOS)
    throw new Error(
      `O pc${QUEM_CAI} levou ${voltaSegundos.toFixed(1)} s para voltar depois que a rede voltou ` +
        `(o máximo é ${VOLTA_MAXIMA_SEGUNDOS} s).`,
    )
  const vagaQueCaiu = queda.vaga as number
  // A sala percebeu a queda (a conexão parada acumulou estados e caiu) e o pc3 voltou pela chave do
  // lugar: uma segunda entrada do mesmo endereço, na MESMA vaga.
  relatorio.salaViuAQueda = aberta.saida.includes(`Jogador ${vagaQueCaiu} caiu.`)
  relatorio.voltouPelaChave =
    entradas.filter((e) => e.de === ip(QUEM_CAI) && e.vaga === vagaQueCaiu).length >= 2
  if (!relatorio.salaViuAQueda)
    throw new Error(`A sala não mostrou a queda do jogador ${vagaQueCaiu}.`)
  if (!relatorio.voltouPelaChave)
    throw new Error(`O pc${QUEM_CAI} não voltou pela chave ao lugar ${vagaQueCaiu}.`)
  relatorio.hashes = {
    ticksDoKernel: doKernel.size,
    ticksVistosPelosQuatro: comuns.length,
    porComputador,
    entradas,
  }
} catch (erro) {
  falha = erro
  relatorio.erro = String(erro).slice(0, 4000)
} finally {
  // As saídas de cada computador e da sala ficam no artefato, passe ou não.
  const saidas = join(trabalho, 'saidas')
  mkdirSync(saidas, { recursive: true })
  if (sala) writeFileSync(join(saidas, 'sala.txt'), sala.saida)
  for (const jogador of jogadores)
    writeFileSync(join(saidas, `${jogador.rotulo}.txt`), jogador.saida)
  limpar()
  if (saida) {
    mkdirSync(dirname(resolve(saida)), { recursive: true })
    writeFileSync(saida, `${JSON.stringify(relatorio, null, 2)}\n`)
  }
}
if (falha) {
  console.error(falha)
  if (sala) console.error(`Sala:\n${sala.saida}`)
  for (const jogador of jogadores) console.error(`${jogador.rotulo}:\n${jogador.saida}`)
  process.exit(1)
}
console.log(JSON.stringify({ ok: true, ...relatorio, relatorios: undefined }, null, 2))
