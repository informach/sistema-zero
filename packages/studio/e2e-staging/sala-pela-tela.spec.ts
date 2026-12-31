import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Locator, test } from '@playwright/test'
import {
  abrirEstudio,
  abrirQuatroJogadores,
  abrirSalaDaEquipe,
  bloqueiosVistos,
  CORES_DAS_VAGAS,
  caso,
  codigosDaRodada,
  convidadaNoKids,
  criarProjetoPython,
  editorAberto,
  encerrarUltimaSala,
  entrar,
  equipeNoKids,
  escreverCodigo,
  esperarFase,
  estadoDaSala,
  faseDaSala,
  fecharExtensoes,
  focarTela,
  foto,
  instalar,
  irParaPonte,
  type Json,
  limpar,
  lugarDaCrianca,
  ms,
  ondeEstaACor,
  passo,
  quadrosDe,
  RAIZ_DO_REPO,
  RODADA,
  salaDaEquipe,
  slug,
  trazerEAbrir,
  ultimaSala,
} from './estudio'
import { mascarar, type Pessoa } from './staging'

/**
 * A sala online PELA TELA na staging, motor por motor (MP-22, MP-34 a MP-43): a equipe abre a sala
 * na aba "Quatro jogadores" do editor do Kids, gera o convite; a convidada (outra família) abre o
 * convite no app Kids, pede, o responsável dela deixa e a equipe aprova; as duas ficam prontas e
 * jogam pela borda pública (WSS) por alguns minutos. A prova é o controle de uma pessoa aparecendo
 * na tela da outra, nos dois sentidos, medido a cada jogada (o tempo da tecla até o personagem andar
 * na outra tela), sem queda, e o encerramento visto pela convidada.
 *
 * Antes de 31/12/2026 a CSP dos apps recusava o socket da borda (`connect-src 'self' https:`); o
 * `multiplayerConnectSrc` (member-shell) acrescenta a origem WSS de `MULTIPLAYER_SOCKET_URL`.
 *
 * O grupo (`ACEITE_GRUPO`) é `javascript` (os cinco motores JS, com os projetos de
 * `projetos-sala.ts`), `python` (os cinco Python, criados pela tela), o começo do item de um motor
 * (`mp38`, `mp44` ou `mp44b`) ou `todos`. Sem ele, vem da ref do workflow:
 * `qa/aceite-staging-sala-tela-js-*`, `-py-*`, `-mp38-*` ou `-mp44-*`.
 *
 * MP-44 (31/12/2026): o Mundo 3D do Pro (grupo `pro`, fora do `javascript`). A equipe traz o
 * projeto convertido para o Pro, o editor abre na rota do Pro (`/estudio/pro/:id`) e a sala sai da
 * aba "Quatro jogadores" de lá; a convidada recebe o jogo compilado no studio-runtime (`jogo-pro`).
 * O `mp44` é o Mundo 3D do Pro só com o `three` (a foto do mundo pela execução leve); o `mp44b`,
 * com o React no placar (a foto do mundo pelo compilador do studio-runtime).
 */

const DA_REF = /sala-tela-(js|py|mp\d{2}[a-z]?)-/.exec(process.env.GITHUB_REF_NAME ?? '')?.[1]
const GRUPO =
  process.env.ACEITE_GRUPO ??
  (DA_REF === 'js' ? 'javascript' : DA_REF === 'py' ? 'python' : (DA_REF ?? 'todos'))
const MINUTOS = Number(process.env.ACEITE_SALA_TELA_MIN ?? '3')

type Posicao = readonly [number, number]
interface Tela {
  readonly nome: 'equipe' | 'convidada'
  readonly pessoa: Pessoa
  readonly iframe: Locator
}

/**
 * Como ler, numa tela, onde está o personagem de uma vaga. `reconhecer` existe quando o projeto não
 * diz a pose dos outros (o Mundo 3D): acha o personagem da outra pessoa pela cena, com ela andando.
 */
interface Leitor {
  readonly limiar: number
  posicao(tela: Tela, vaga: number): Promise<Posicao | null>
  reconhecer?(
    tela: Tela,
    vaga: number,
    mover: () => Promise<() => Promise<void>>,
    propria: () => Promise<Posicao | null>,
  ): Promise<Json>
}

// ── Leitores.

/** Python: a cor da vaga (`CORES_DAS_VAGAS` dos programas do laboratório) nos quadros da tela. */
const leitorPython: Leitor = {
  limiar: 4,
  async posicao(tela, vaga) {
    const cor = CORES_DAS_VAGAS[vaga]
    if (!cor) return null
    const achou = await ondeEstaACor(await quadrosDe(tela.iframe), cor)
    return achou ? [achou.x, achou.y] : null
  },
}

/** Em cada quadro da tela, a função do projeto (`window.posicaoDe`), no primeiro que responder. */
async function posicaoDoProjeto(tela: Tela, vaga: number): Promise<Posicao | null> {
  for (const quadro of await quadrosDe(tela.iframe)) {
    const p = await quadro
      .evaluate((v) => {
        const f = (window as unknown as { posicaoDe?: (v: number) => unknown }).posicaoDe
        return typeof f === 'function' ? (f(v) ?? null) : undefined
      }, vaga)
      .catch(() => undefined)
    if (p === undefined) continue
    if (Array.isArray(p) && p.every((n) => Number.isFinite(n))) return [Number(p[0]), Number(p[1])]
    return null
  }
  return null
}

const leitorJs = (limiar: number): Leitor => ({ limiar, posicao: posicaoDoProjeto })

/**
 * Mundo 3D: a própria pessoa pelo projeto; a outra pela cena do motor. O `three` avisa as cenas que
 * cria ao gancho das ferramentas dele (`__THREE_DEVTOOLS__`), que o aceite põe em cada quadro antes
 * de carregar; a réplica da outra pessoa é o objeto que anda quando só ela aperta a seta. O que se
 * mexe sozinho (medido antes, 3 s com ninguém apertando) só conta se andar bem mais do que andava.
 */
function leitorMundo3d(): Leitor {
  const reconhecidos = new Map<string, string>()
  const chave = (tela: Tela, vaga: number) => `${tela.nome}:${vaga}`
  async function quadroDaCena(tela: Tela) {
    for (const quadro of await quadrosDe(tela.iframe)) {
      const n = await quadro
        .evaluate(() => (window as unknown as { __cenasSZ?: unknown[] }).__cenasSZ?.length ?? 0)
        .catch(() => 0)
      if (n > 0) return quadro
    }
    return null
  }
  return {
    limiar: 0.15,
    async posicao(tela, vaga) {
      const propria = await posicaoDoProjeto(tela, vaga)
      if (propria) return propria
      const uuid = reconhecidos.get(chave(tela, vaga))
      const quadro = uuid ? await quadroDaCena(tela) : null
      if (!uuid || !quadro) return null
      return quadro
        .evaluate((id) => {
          type Obj = { matrixWorld: { elements: number[] } }
          for (const cena of (
            window as unknown as {
              __cenasSZ: { getObjectByProperty(k: string, v: string): Obj | undefined }[]
            }
          ).__cenasSZ) {
            const o = cena.getObjectByProperty('uuid', id)
            if (o)
              return [o.matrixWorld.elements[12] ?? 0, o.matrixWorld.elements[14] ?? 0] as const
          }
          return null
        }, uuid)
        .catch(() => null)
    },
    async reconhecer(tela, vaga, mover, propria) {
      const quadro = await quadroDaCena(tela)
      if (!quadro) throw new Error(`A tela da ${tela.nome} não tem cena do three para ler.`)
      const fotografar = () =>
        quadro.evaluate(() => {
          type Obj = { uuid: string; matrixWorld: { elements: number[] } }
          const escopo = window as unknown as {
            __cenasSZ: { traverse(f: (o: Obj) => void): void }[]
            __szFoto: Map<string, number[]>
          }
          const foto = new Map<string, number[]>()
          for (const cena of escopo.__cenasSZ)
            cena.traverse((o) => {
              const e = o.matrixWorld?.elements
              if (e) foto.set(o.uuid, [e[12] ?? 0, e[13] ?? 0, e[14] ?? 0])
            })
          escopo.__szFoto = foto
          return foto.size
        })
      const andaram = (limiar: number) =>
        quadro.evaluate((l) => {
          type Obj = { uuid: string; type: string; matrixWorld: { elements: number[] } }
          const escopo = window as unknown as {
            __cenasSZ: { traverse(f: (o: Obj) => void): void }[]
            __szFoto: Map<string, number[]>
          }
          const saida: { uuid: string; tipo: string; d: number }[] = []
          for (const cena of escopo.__cenasSZ)
            cena.traverse((o) => {
              const antes = escopo.__szFoto.get(o.uuid)
              const e = o.matrixWorld?.elements
              if (!antes || !e) return
              const d = Math.hypot((e[12] ?? 0) - (antes[0] ?? 0), (e[14] ?? 0) - (antes[2] ?? 0))
              if (d > l) saida.push({ uuid: o.uuid, tipo: o.type, d })
            })
          return saida.sort((a, b) => b.d - a.d)
        }, limiar)
      // Com ninguém apertando, o que se mexe sozinho (efeitos, nuvens) fica de fora.
      const objetos = await fotografar()
      await tela.pessoa.page.waitForTimeout(3_000)
      const sozinhos = new Map((await andaram(0.005)).map((o) => [o.uuid, o.d]))
      await fotografar()
      const daOutraAntes = await propria()
      const inicio = performance.now()
      const parar = await mover()
      let vistos: { uuid: string; tipo: string; d: number }[] = []
      try {
        let achado: { uuid: string; tipo: string; d: number } | undefined
        const prazo = performance.now() + 20_000
        while (!achado && performance.now() < prazo) {
          await tela.pessoa.page.waitForTimeout(250)
          vistos = await andaram(0.3)
          achado = vistos.find((o) => o.d > 3 * (sozinhos.get(o.uuid) ?? 0) + 0.1)
        }
        if (!achado) {
          const daOutraDepois = await propria()
          throw new Error(
            `Nada andou na cena da ${tela.nome} com a outra pessoa apertando a seta (${objetos} objetos, ${sozinhos.size} se mexem sozinhos; os que andaram: ${JSON.stringify(vistos.slice(0, 8).map((o) => ({ tipo: o.tipo, d: Number(o.d.toFixed(2)), sozinho: Number((sozinhos.get(o.uuid) ?? 0).toFixed(2)) })))}; a outra pessoa na própria tela: ${JSON.stringify(daOutraAntes)} -> ${JSON.stringify(daOutraDepois)}).`,
          )
        }
        reconhecidos.set(chave(tela, vaga), achado.uuid)
        return { objetos, sozinhos: sozinhos.size, tipo: achado.tipo, ms: ms(inicio) }
      } finally {
        await parar()
      }
    },
  }
}

/** O gancho do `three` em todo quadro, antes de qualquer script (só junta as cenas criadas). */
const GANCHO_THREE = `(() => {
  if (window.__cenasSZ) return;
  const cenas = [];
  const alvo = new EventTarget();
  alvo.addEventListener('observe', (evento) => {
    const d = evento.detail;
    if (d && d.isScene) cenas.push(d);
  });
  Object.defineProperty(window, '__THREE_DEVTOOLS__', { value: alvo, configurable: true });
  Object.defineProperty(window, '__cenasSZ', { value: cenas, configurable: true });
})();`

// ── Os motores.

interface Motor {
  readonly item: string
  readonly nome: string
  readonly grupo: 'javascript' | 'python' | 'pro'
  readonly leitor: () => Leitor
  /** Deixa o projeto do motor, com o Multiplayer, aberto no editor e guardado na conta. */
  preparar(equipe: Pessoa, nome: string): Promise<Json>
}

/** O programa do laboratório Python (as regras da família em `sz.rules.*` e a parte de jogo). */
function programaDoLaboratorio(chave: string) {
  const fonte = (
    JSON.parse(
      readFileSync(
        join(
          RAIZ_DO_REPO,
          'packages/studio/e2e-runtime/fixtures/multiplayer-python-lab/source.json',
        ),
        'utf8',
      ),
    ) as Record<string, string>
  )[chave]
  if (!fonte) throw new Error(`Sem o programa do laboratório para ${chave}.`)
  return fonte
}

/**
 * O Pygame Zero da sala: as regras do laboratório (`pgzero`) e as naves como `Actor` do desenho
 * `jogador` (o desenho do Pinta que o exemplo de referência traz ao projeto), cada uma com a marca da
 * cor da vaga ao lado, desenhada pelo jogo na pose que a ligação confirmou. Sem `update`, como o
 * exemplo de referência: o Pygame Zero só chama o `draw` quando algo muda, e a pose que a sala
 * confirma pede o quadro (PGZERO-REDESENHO-20261231). Antes do conserto, a marca da outra pessoa
 * ficava parada na tela de quem não apertava nada (run 52957831471).
 */
function programaPygameZero() {
  const laboratorio = programaDoLaboratorio('pgzero')
  const corte = laboratorio.indexOf('import pgzrun')
  if (corte < 0) throw new Error('O programa do laboratório do Pygame Zero mudou.')
  const cores = Object.entries(CORES_DAS_VAGAS)
    .map(([vaga, [r, g, b]]) => `${vaga}: (${r}, ${g}, ${b})`)
    .join(', ')
  return `${laboratorio.slice(0, corte)}import pgzrun

WIDTH = 640
HEIGHT = 480
TITLE = "Naves da família"
CORES = {${cores}}
naves = {}


@sz.when_started()
def preparar():
    for jogador in sz.for_each_player():
        nave = Actor("jogador")
        naves[jogador] = nave
        sz.bind_player(nave, jogador)
    sz.use_player_controls(naves[sz.my_player()])


def draw():
    screen.fill((20, 24, 60))
    for jogador, nave in naves.items():
        screen.draw.filled_rect(Rect((nave.x + 50, nave.y - 10), (20, 20)), CORES[jogador])
        nave.draw()


pgzrun.go()
`
}

/** "Guardado", volta à galeria (a saída sobe o projeto para a conta) e reabre: a sala lê a conta. */
async function guardarEReabrir(equipe: Pessoa, nome: string) {
  return passo(equipe, 'guardar e reabrir', async () => {
    const inicio = performance.now()
    await expect(equipe.page.getByText('Guardado', { exact: true }).first()).toBeVisible({
      timeout: 120_000,
    })
    const ateGuardado = ms(inicio)
    await equipe.page.getByRole('button', { name: 'Voltar para Meus projetos' }).click()
    await expect(
      equipe.page
        .getByRole('button', { name: 'Novo projeto' })
        .or(equipe.page.getByText('O Estúdio não abriu agora'))
        .first(),
    ).toBeVisible({ timeout: 60_000 })
    await equipe.page.waitForTimeout(5_000)
    // A galeria de novo pelo endereço: com "O Estúdio não abriu agora" (visto no run 52968314687),
    // o "Tentar de novo" como a criança, registrado (`abrirEstudio`).
    const { contas } = await entrar()
    await abrirEstudio(equipe.page, contas.kids)
    await equipe.page
      .getByRole('button', { name: `Abrir: ${nome}` })
      .first()
      .click()
    await expect(editorAberto(equipe.page)).toBeVisible({ timeout: 90_000 })
    return ateGuardado
  })
}

function motorJs(
  item: string,
  nome: string,
  motor: string,
  leitor: () => Leitor,
  grupo: 'javascript' | 'pro' = 'javascript',
): Motor {
  return {
    item,
    nome,
    grupo,
    leitor,
    async preparar(equipe, nomeDoProjeto) {
      const { contas } = await entrar()
      const projeto = JSON.parse(
        execFileSync(
          'bun',
          ['--no-env-file', 'packages/studio/e2e-staging/projetos-sala.ts', motor],
          {
            cwd: RAIZ_DO_REPO,
            encoding: 'utf8',
            maxBuffer: 32 * 1024 * 1024,
          },
        ),
      ) as Json
      const trazer = await trazerEAbrir(equipe, contas.kids, projeto, nomeDoProjeto)
      const ateGuardado = await guardarEReabrir(equipe, nomeDoProjeto)
      return { trazer, ateGuardado }
    },
  }
}

function motorPython(
  item: string,
  nome: string,
  pedido: { extensao?: string; ponto?: RegExp; fonte: () => string; exemplo?: string },
): Motor {
  return {
    item,
    nome,
    grupo: 'python',
    leitor: () => leitorPython,
    async preparar(equipe, nomeDoProjeto) {
      const { contas } = await entrar()
      const tempos: Json = {}
      const criado = await criarProjetoPython(equipe, contas.kids, {
        nome: nomeDoProjeto,
        jeito: 'blocos',
        ...(pedido.ponto ? { ponto: pedido.ponto } : {}),
      })
      tempos.criarAteEditor = criado.criarAteEditor
      await irParaPonte(equipe)
      if (pedido.extensao) tempos.instalarMotor = await instalar(equipe, pedido.extensao)
      tempos.instalarMultiplayer = await instalar(equipe, 'Multiplayer')
      await fecharExtensoes(equipe.page)
      if (pedido.exemplo) tempos.exemplo = await usarExemplo(equipe, pedido.exemplo)
      const colagem = await escreverCodigo(equipe, pedido.fonte())
      tempos.ateGuardado = await guardarEReabrir(equipe, nomeDoProjeto)
      return { tempos, colagem }
    },
  }
}

/**
 * "Exemplos de referência" da aba "Quatro jogadores" (só a equipe): "Usar este exemplo" põe no
 * projeto o código e os desenhos do exemplo (no Pygame Zero, o `jogador` do `Actor`).
 */
async function usarExemplo(equipe: Pessoa, id: string) {
  const { page } = equipe
  return passo(equipe, `exemplo ${id}`, async () => {
    await abrirQuatroJogadores(equipe)
    const secao = page.getByRole('region', { name: 'Exemplos de referência' })
    await expect(secao).toBeVisible({ timeout: 60_000 })
    const inicio = performance.now()
    await secao.getByRole('button', { name: 'Ver os exemplos' }).click()
    const exemplo = secao.locator(`li[data-example-id="${id}"]`)
    await expect(exemplo).toBeVisible({ timeout: 60_000 })
    await exemplo.getByRole('button', { name: 'Usar este exemplo' }).click()
    await exemplo.getByRole('button', { name: 'Trocar o código' }).click()
    await expect(secao.getByRole('status')).toHaveText('Pronto! O exemplo está no projeto.', {
      timeout: 60_000,
    })
    return ms(inicio)
  })
}

const MOTORES: readonly Motor[] = [
  motorJs('mp34-jogo-2d', 'Jogo 2D', 'game-2d', () => leitorJs(3)),
  motorJs('mp35-jogo-2d-avancado', 'Jogo 2D Avançado', 'game-2d-advanced', () => leitorJs(3)),
  motorJs('mp36-jogo-3d', 'Jogo 3D', 'game-3d', () => leitorJs(0.15)),
  motorJs('mp37-jogo-3d-avancado', 'Jogo 3D Avançado', 'game-3d-advanced', () => leitorJs(0.15)),
  motorJs('mp38-mundo-3d', 'Mundo 3D', 'world-3d', leitorMundo3d),
  motorJs('mp44-mundo-3d-pro', 'Mundo 3D do Pro', 'world-3d-pro', leitorMundo3d, 'pro'),
  motorJs(
    'mp44b-mundo-3d-pro-react',
    'Mundo 3D do Pro com React',
    'world-3d-pro-react',
    leitorMundo3d,
    'pro',
  ),
  motorPython('mp39-turtle', 'Turtle', {
    ponto: /^Desenho com a tartaruga/,
    fonte: () => programaDoLaboratorio('main.py'),
  }),
  motorPython('mp40-pygame-zero', 'Pygame Zero', {
    extensao: 'Pygame Zero',
    exemplo: 'multiplayer:python-pgzero:cooperacao',
    fonte: programaPygameZero,
  }),
  motorPython('mp41-pygame-ce', 'Pygame-ce', {
    extensao: 'Pygame-ce',
    fonte: () => programaDoLaboratorio('pygame'),
  }),
  motorPython('mp42-raylib-2d', 'Raylib 2D', {
    extensao: 'Raylib 2D',
    fonte: () => programaDoLaboratorio('raylib2d'),
  }),
  motorPython('mp43-raylib-3d', 'Raylib 3D', {
    extensao: 'Raylib 3D',
    fonte: () => programaDoLaboratorio('raylib3d'),
  }),
]

// ── A sala.

/**
 * MP-44: o jogo compilado do Pro da sala pelo BFF do Kids (`POST …/salas/:id/jogo-pro`, o pedido da
 * página de quem joga), na sala que a equipe acabou de abrir: o studio-runtime compila a projeção.
 */
async function jogoProPeloBff(equipe: Pessoa) {
  const sala = ultimaSala.get(equipe.page)
  if (!sala) throw new Error('O aceite não viu a sala que a equipe abriu.')
  return equipe.page.evaluate(async ({ roomId, generation }) => {
    const sessao = document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
    const inicio = performance.now()
    const r = await fetch(`/api/multiplayer/salas/${roomId}/jogo-pro`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'idempotency-key': `aceite-${crypto.randomUUID()}`,
        ...(sessao ? { 'x-sz-session': sessao } : {}),
      },
      body: JSON.stringify({ generation }),
      cache: 'no-store',
    })
    const corpo = (await r.json().catch(() => null)) as {
      artifact?: { url?: unknown }
      revision?: unknown
      error?: { code?: unknown; message?: unknown }
    } | null
    return {
      status: r.status,
      ms: Math.round(performance.now() - inicio),
      artefato: typeof corpo?.artifact?.url === 'string',
      revisao: typeof corpo?.revision === 'string',
      codigo: typeof corpo?.error?.code === 'string' ? corpo.error.code : null,
      mensagem:
        typeof corpo?.error?.message === 'string' ? corpo.error.message.slice(0, 200) : null,
    }
  }, sala)
}

const percentil = (lista: readonly number[], p: number) => {
  if (!lista.length) return null
  const ordem = [...lista].sort((a, b) => a - b)
  return ordem[Math.min(ordem.length - 1, Math.ceil((p / 100) * ordem.length) - 1)] ?? null
}

/**
 * A pessoa segura a seta na própria tela até o personagem dela andar na tela da outra pessoa: o
 * tempo da tecla até lá (o servidor confirma e manda às duas telas). A medida só começa com o
 * personagem parado na outra tela (duas leituras seguidas, a 300 ms, no mesmo lugar): o resto da
 * jogada anterior ainda chegando não conta como resposta a esta tecla.
 */
async function jogadaMedida(
  leitor: Leitor,
  de: Tela,
  na: Tela,
  vaga: number,
  tecla: 'ArrowLeft' | 'ArrowRight',
) {
  await focarTela(de.iframe)
  let antes = await leitor.posicao(na, vaga)
  if (!antes) throw new Error(`A tela da ${na.nome} não mostra o personagem da ${de.nome}.`)
  const ateParar = performance.now()
  for (let parado = false; !parado; ) {
    if (performance.now() - ateParar > 10_000)
      throw new Error(`O personagem da ${de.nome} não parou na tela da ${na.nome} em 10 s.`)
    await de.pessoa.page.waitForTimeout(300)
    const agora = await leitor.posicao(na, vaga)
    if (!agora) throw new Error(`O personagem da ${de.nome} sumiu da tela da ${na.nome}.`)
    parado = Math.hypot(agora[0] - antes[0], agora[1] - antes[1]) <= leitor.limiar / 4
    antes = agora
  }
  const base = antes
  const inicio = performance.now()
  await de.pessoa.page.keyboard.down(tecla)
  let dx = 0
  try {
    await expect
      .poll(
        async () => {
          const p = await leitor.posicao(na, vaga)
          dx = p ? p[0] - base[0] : 0
          return p ? Math.hypot(p[0] - base[0], p[1] - base[1]) : 0
        },
        { timeout: 15_000, intervals: [100, 150, 200] },
      )
      .toBeGreaterThan(leitor.limiar)
    return { ms: ms(inicio), x: base[0], dx }
  } finally {
    await de.pessoa.page.keyboard.up(tecla)
  }
}

async function salaPelaTela(motor: Motor, equipe: Pessoa, convidada: Pessoa, minutos: number) {
  const { contas } = await entrar()
  const leitor = motor.leitor()
  const tempos: Json = {}
  const evidencia: Json = { motor: motor.nome, tempos }
  let aberta = false
  const painel = salaDaEquipe(equipe.page)
  try {
    await abrirQuatroJogadores(equipe)
    await expect(painel).toBeVisible({ timeout: 30_000 })
    const inicioDaSala = performance.now()
    evidencia.tentativasDeAbrir = await passo(equipe, 'abrir a sala online', () =>
      abrirSalaDaEquipe(equipe.page),
    )
    aberta = true
    tempos.abrirAteSala = ms(inicioDaSala)
    evidencia.abertaUtc = new Date().toISOString()
    // MP-44: o jogo do Pro da sala compila no studio-runtime (antes, 502 `PRO_BUILD_FAILED`).
    if (motor.grupo === 'pro') {
      evidencia.jogoPro = await passo(equipe, 'jogo-pro pelo BFF', () => jogoProPeloBff(equipe))
      const jogoPro = evidencia.jogoPro as { status: number; artefato: boolean; revisao: boolean }
      if (jogoPro.status !== 200 || !jogoPro.artefato || !jogoPro.revisao)
        throw new Error(`O jogo do Pro da sala não compilou: ${JSON.stringify(evidencia.jogoPro)}.`)
    }
    const codigoDaSala = (await painel.locator('[data-online-code]').textContent())?.trim() ?? ''
    if (codigoDaSala) {
      mascarar(codigoDaSala)
      codigosDaRodada.push(codigoDaSala)
    }
    await painel.getByRole('button', { name: 'Gerar o convite' }).click()
    const campoDoConvite = painel.locator('[data-online-invitation-code]')
    await expect(campoDoConvite).toHaveText(/\S{20,}/, { timeout: 30_000 })
    const convite = ((await campoDoConvite.textContent()) ?? '').trim()
    mascarar(convite)
    codigosDaRodada.push(convite)

    // A convidada abre o link do convite já com a sessão dela.
    const inicioDoPedido = performance.now()
    const pedido = await passo(convidada, 'pedir para entrar', async () => {
      await convidada.page.goto(`${contas.kids}/sala#${convite}`)
      await expect(
        convidada.page.getByRole('heading', { name: 'Você recebeu um convite para jogar' }),
      ).toBeVisible({ timeout: 60_000 })
      const pedir = convidada.page.getByRole('button', { name: 'Pedir para entrar' })
      await expect(pedir).toBeEnabled({ timeout: 60_000 })
      const resposta = convidada.page.waitForResponse(
        (r) =>
          r.url().endsWith('/api/multiplayer/convites/pedido') && r.request().method() === 'POST',
        { timeout: 60_000 },
      )
      await pedir.click()
      const r = await resposta
      const corpo = (await r.json().catch(() => null)) as Json | null
      const request = (corpo?.request ?? {}) as Json
      return { http: r.status(), id: String(request.id ?? ''), status: request.status ?? null }
    })
    if (pedido.id) {
      mascarar(pedido.id)
      codigosDaRodada.push(pedido.id)
    }
    evidencia.pedido = { http: pedido.http, status: pedido.status }
    if (pedido.http !== 201 && pedido.http !== 200)
      throw new Error(`O pedido para entrar respondeu ${pedido.http}.`)
    if (pedido.status === 'guardian_pending') {
      const { familia } = await entrar()
      const aprovou = await fetch(
        `${contas.gateway}/multiplayer/v1/guardian/admissions/${pedido.id}/approve`,
        {
          method: 'POST',
          headers: { authorization: `Bearer ${familia}`, 'content-type': 'application/json' },
          body: '{}',
        },
      )
      evidencia.responsavel = { http: aprovou.status }
      if (!aprovou.ok) throw new Error(`O responsável não conseguiu deixar: ${aprovou.status}.`)
    }
    await passo(equipe, 'aprovar o pedido', async () => {
      const pedidos = painel.locator('[data-online-requests]')
      await expect(pedidos.getByRole('button', { name: 'Aprovar' })).toHaveCount(1, {
        timeout: 60_000,
      })
      await pedidos.getByRole('button', { name: 'Aprovar' }).click()
    })
    await passo(convidada, 'entrar na sala', async () => {
      await convidada.page.waitForURL(/\/sala\/[0-9a-f-]{36}\?g=\d+$/, { timeout: 60_000 })
      await expect(convidada.page.getByRole('heading', { name: 'Você está na sala' })).toBeVisible({
        timeout: 60_000,
      })
    })
    tempos.pedidoAteNaSala = ms(inicioDoPedido)
    await expect(estadoDaSala(equipe.page)).toContainText('Na sala: 2 de 4', { timeout: 60_000 })

    // Prontas e a partida.
    const inicioDaPartida = performance.now()
    await passo(convidada, 'estou pronta', () =>
      convidada.page.getByRole('button', { name: 'Estou pronto' }).click(),
    )
    await painel.getByRole('button', { name: 'Estou pronto' }).click()
    await expect(estadoDaSala(equipe.page)).toContainText('Prontos: 2', { timeout: 60_000 })
    await painel.getByRole('button', { name: 'Começar a partida' }).click()
    await passo(equipe, 'partida começa', () => esperarFase(equipe.page, 'playing', 300_000))
    tempos.comecarAteJogando = ms(inicioDaPartida)

    const vaga = await lugarDaCrianca(convidada.page)
    evidencia.vagaDaConvidada = vaga
    const telaDaEquipe: Tela = {
      nome: 'equipe',
      pessoa: equipe,
      iframe: painel.locator('iframe[data-online-screen]'),
    }
    const telaDaConvidada: Tela = {
      nome: 'convidada',
      pessoa: convidada,
      iframe: convidada.page
        .getByRole('region', { name: 'Jogo' })
        .locator('iframe[data-online-screen]'),
    }
    const vagaDe = (tela: Tela) => (tela.nome === 'equipe' ? 1 : vaga)

    // As duas peças nas duas telas (no Mundo 3D, a da outra pessoa reconhecida andando).
    const inicioDasPecas = performance.now()
    const reconhecimento: Json = {}
    for (const tela of [telaDaConvidada, telaDaEquipe]) {
      await passo(tela.pessoa, `as duas peças na tela da ${tela.nome}`, async () => {
        await expect(tela.iframe).toHaveCount(1, { timeout: 180_000 })
        const outra = tela === telaDaEquipe ? telaDaConvidada : telaDaEquipe
        await expect
          .poll(async () => Boolean(await leitor.posicao(tela, vagaDe(tela))), {
            timeout: 240_000,
            intervals: [1_000, 2_000, 3_000],
          })
          .toBe(true)
        if (leitor.reconhecer && !(await leitor.posicao(tela, vagaDe(outra)))) {
          reconhecimento[tela.nome] = await leitor.reconhecer(
            tela,
            vagaDe(outra),
            async () => {
              await focarTela(outra.iframe)
              await outra.pessoa.page.keyboard.down('ArrowRight')
              return () => outra.pessoa.page.keyboard.up('ArrowRight')
            },
            () => leitor.posicao(outra, vagaDe(outra)),
          )
        }
        await expect
          .poll(async () => Boolean(await leitor.posicao(tela, vagaDe(outra))), {
            timeout: 240_000,
            intervals: [1_000, 2_000, 3_000],
          })
          .toBe(true)
      })
    }
    tempos.jogandoAteAsDuasPecas = ms(inicioDasPecas)
    if (Object.keys(reconhecimento).length) evidencia.reconhecimento = reconhecimento
    // A tela da sala fica embaixo do editor: a foto mostra a tela, não só o editor.
    await telaDaEquipe.iframe.scrollIntoViewIfNeeded().catch(() => undefined)
    await foto(equipe.page, `sala-${slug(motor.nome)}-equipe`)
    await foto(convidada.page, `sala-${slug(motor.nome)}-convidada`)

    // O controle: cada pessoa anda e o personagem dela anda na tela da outra.
    const controle = {
      convidadaNaTelaDaEquipe: [] as number[],
      equipeNaTelaDaConvidada: [] as number[],
    }
    // Cada pessoa anda de volta para onde começou (a seta que aproxima do começo, pelo sentido que
    // a seta direita mostrou na outra tela): ninguém vai parar na parede do mapa.
    let sentido = 0
    const comeco = new Map<string, number>()
    const direitaAumenta = new Map<string, boolean>()
    const jogada = async () => {
      const daConvidada = sentido % 2 === 0
      sentido++
      const [de, na] = daConvidada
        ? [telaDaConvidada, telaDaEquipe]
        : [telaDaEquipe, telaDaConvidada]
      const agora = await leitor.posicao(na, vagaDe(de))
      const inicioX = comeco.get(de.nome) ?? agora?.[0]
      const aumenta = direitaAumenta.get(de.nome) ?? true
      const longeParaMais = agora && inicioX !== undefined ? agora[0] > inicioX : false
      const tecla = longeParaMais === aumenta ? 'ArrowLeft' : 'ArrowRight'
      const r = await passo(de.pessoa, `jogada da ${de.nome} (${tecla})`, () =>
        jogadaMedida(leitor, de, na, vagaDe(de), tecla),
      )
      if (!comeco.has(de.nome)) comeco.set(de.nome, r.x)
      if (Math.abs(r.dx) > 0) direitaAumenta.set(de.nome, (tecla === 'ArrowRight') === r.dx > 0)
      ;(daConvidada ? controle.convidadaNaTelaDaEquipe : controle.equipeNaTelaDaConvidada).push(
        r.ms,
      )
    }
    await jogada()
    await jogada()
    tempos.primeiraJogadaDaConvidada = controle.convidadaNaTelaDaEquipe[0] ?? null
    tempos.primeiraJogadaDaEquipe = controle.equipeNaTelaDaConvidada[0] ?? null

    // Jogam pelos minutos pedidos: a cada 2 s a tela diz como está a sala, e a cada 10 s uma
    // pessoa joga (alternando) e o tempo até a outra tela vai para a conta.
    const quedas = { equipe: 0, convidada: 0 }
    const amostras: Json[] = []
    const fimDoJogo = performance.now() + minutos * 60_000
    let rodada = 0
    let ultimaEquipe = ''
    let ultimaConvidada = ''
    while (performance.now() < fimDoJogo) {
      const frase = (
        (await estadoDaSala(equipe.page)
          .textContent()
          .catch(() => '')) ?? ''
      ).trim()
      const fraseDaCrianca =
        (
          await convidada.page
            .getByRole('status')
            .filter({ hasText: /Na sala|Jogando|conexão|Voltando/ })
            .first()
            .textContent({ timeout: 1_000 })
            .catch(() => '')
        )?.trim() ?? ''
      if (/caiu|Voltando/.test(frase) && !/caiu|Voltando/.test(ultimaEquipe)) quedas.equipe++
      if (/caiu|Voltando/.test(fraseDaCrianca) && !/caiu|Voltando/.test(ultimaConvidada))
        quedas.convidada++
      ultimaEquipe = frase
      ultimaConvidada = fraseDaCrianca
      if (rodada % 15 === 0)
        amostras.push({
          t: new Date().toISOString(),
          fase: await faseDaSala(equipe.page),
          equipe: limpar(frase),
          convidada: limpar(fraseDaCrianca),
        })
      if (rodada % 5 === 4) await jogada()
      rodada++
      await equipe.page.waitForTimeout(2_000)
    }
    evidencia.partida = { minutos, quedas, amostras }
    if ((await faseDaSala(equipe.page)) !== 'playing')
      throw new Error(`A partida não seguiu até o fim: fase ${await faseDaSala(equipe.page)}.`)
    if (quedas.equipe || quedas.convidada)
      throw new Error(`A sala caiu durante a partida: ${JSON.stringify(quedas)}.`)
    // No fim, as duas peças nas duas telas e mais uma jogada de cada uma.
    for (const tela of [telaDaEquipe, telaDaConvidada])
      for (const v of [1, vaga])
        if (!(await leitor.posicao(tela, v)))
          throw new Error(`No fim, a tela da ${tela.nome} não mostra o Jogador ${v}.`)
    await jogada()
    await jogada()
    const todas = [...controle.convidadaNaTelaDaEquipe, ...controle.equipeNaTelaDaConvidada]
    evidencia.controle = {
      ...controle,
      jogadas: todas.length,
      p50: percentil(todas, 50),
      p95: percentil(todas, 95),
      maximo: Math.max(...todas),
    }

    // A equipe encerra; a página da convidada diz que a sala fechou.
    await passo(equipe, 'encerrar a sala', async () => {
      await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
      await esperarFase(equipe.page, 'closed', 60_000)
    })
    aberta = false
    evidencia.fechadaUtc = new Date().toISOString()
    await passo(convidada, 'a sala fechou', () =>
      expect(convidada.page.getByRole('heading', { name: 'A sala fechou' })).toBeVisible({
        timeout: 60_000,
      }),
    )
    return evidencia
  } catch (erro) {
    throw Object.assign(new Error(String(erro)), { evidencia })
  } finally {
    // A sala que a falha deixou aberta fecha antes do próximo motor (a equipe hospeda uma sala
    // por vez): o botão "Encerrar a sala" e, se a tela não fechar, o mesmo pedido pelo BFF.
    if (aberta) {
      evidencia.fechadaUtc = new Date().toISOString()
      await painel
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 10_000 })
        .catch(() => undefined)
      const fechou = await esperarFase(equipe.page, 'closed', 30_000)
        .then(() => true)
        .catch(() => false)
      evidencia.encerrarDepoisDaFalha = fechou
        ? 'pela tela'
        : await encerrarUltimaSala(equipe.page).catch((e) => limpar(String(e)).slice(0, 200))
    }
  }
}

// ── Os casos.

test.describe.configure({ mode: 'default' })

for (const motor of MOTORES.filter(
  (m) => GRUPO === 'todos' || m.grupo === GRUPO || m.item.startsWith(`${GRUPO}-`),
))
  test(`${motor.nome}: a sala online pela tela, com duas pessoas jogando`, async ({ browser }) => {
    test.setTimeout((14 + MINUTOS) * 60_000)
    const evidencia: Json = { motor: motor.nome, minutos: MINUTOS }
    const desde = Date.now()
    await caso(`sala-pela-tela-${motor.item}`, evidencia, async () => {
      const equipe = await equipeNoKids(browser)
      const convidada = await convidadaNoKids(browser)
      for (const pessoa of [equipe, convidada]) await pessoa.contexto.addInitScript(GANCHO_THREE)
      try {
        const nome = `Aceite sala tela ${motor.nome} ${RODADA}`
        evidencia.preparo = await motor.preparar(equipe, nome)
        Object.assign(evidencia, await salaPelaTela(motor, equipe, convidada, MINUTOS))
      } catch (erro) {
        Object.assign(evidencia, (erro as { evidencia?: Json }).evidencia ?? {})
        throw erro
      } finally {
        evidencia.bloqueios = [
          ...new Set(
            bloqueiosVistos.filter((b) => b.t >= desde).map((b) => `${b.quem}: ${b.texto}`),
          ),
        ].slice(0, 10)
        evidencia.errosDasPaginas = {
          equipe: equipe.erros.slice(-10).map(limpar),
          convidada: convidada.erros.slice(-10).map(limpar),
        }
        await equipe.contexto.close().catch(() => undefined)
        await convidada.contexto.close().catch(() => undefined)
      }
    })
  })
