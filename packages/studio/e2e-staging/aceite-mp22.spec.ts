import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Frame, type Locator, type Page, test } from '@playwright/test'
import {
  bff,
  borda,
  type Contas,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  mascarar,
  novaPessoa,
  type Pessoa,
  RAIZ,
  registrar,
} from './staging'

/**
 * Aceite da release Python Multiplayer na staging (MP-22 e MP-30/31/36-44), PELA TELA, com as contas
 * de teste e nada mais. Desde 29/12/2026 o perfil Kids da própria conta da equipe tem o catálogo
 * inteiro na staging (`PREVIA-EQUIPE-KIDS-20261229.md`): o "Novo projeto" oferece o Python, a
 * galeria abre os projetos do laboratório e a aba "Quatro jogadores" aparece.
 *
 * Cada caso é um teste próprio (um que falha não impede os outros) e termina num resultado
 * (`resultado.json`): `passou` ou `falhou`, com o que foi medido. Não existe "não provado": o que a
 * conta não alcança é uma falha com o motivo lido do produto (Members, BFF ou tela).
 */

const WORKER = 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
const NOVA = {
  releaseId: '2026-12-28-multiplayer-sdk-1',
  manifestSha256: '036f7caa6e34e135d8709436efe6472bd3d6a65c74c0307f3b4fc767a05045db',
}
const ANTIGA = {
  releaseId: '2026-12-24-multiplayer-raylib-1',
  manifestSha256: '5b2c99712c42dc4d89c3e8d1d082250dd80437d6c21075f63bfa5f4e6d79ce38',
}
/** A release ativa no catálogo do Kids desde 29/12 (política `0b3c18bb`). */
const ESCOLA = {
  releaseId: '2026-12-29-multiplayer-escola-1',
  manifestSha256: '083c08fe76cc89875617b73c1e8f5945f25b8f29af8169454c01eb90cdba782a',
}
const RAIZ_DO_REPO = fileURLToPath(new URL('../../..', import.meta.url))
/** A sala do Jogo 2D (prova de sala da staging), como nos aceites anteriores. */
const SALA_MINUTOS = Number(process.env.ACEITE_SALA_ABERTA_MIN ?? '10')
/** Cada sala Python jogada pela tela. */
const SALA_PYTHON_MINUTOS = Number(process.env.ACEITE_SALA_PYTHON_MIN ?? '3')
/** Sufixo dos projetos criados neste run (o "Novo projeto" recusa nome repetido). */
// O GitHub conserva o ID ao repetir a execução. A galeria já pode ter os nomes anteriores.
const idDaRodada = (process.env.GITHUB_RUN_ID ?? String(Date.now())).slice(-6)
const RODADA = `${idDaRodada}-${process.env.GITHUB_RUN_ATTEMPT ?? '1'}`

/** As cores de cada vaga nos programas do laboratório (`multiplayer-python-authoring/program.ts`). */
const CORES_DAS_VAGAS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
const VERMELHO: [number, number, number] = [220, 38, 38]
const AZUL: [number, number, number] = [17, 34, 170]

type Json = Record<string, unknown>
const objeto = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
type Estado = 'passou' | 'falhou'

// ── Registro dos resultados (um arquivo por linha; o `resultado.json` junta todos).

const RESULTADOS = join(RAIZ, 'resultados.jsonl')
function resultado(item: string, estado: Estado, evidencia: unknown) {
  registrar('resultado', { item, estado, evidencia })
  appendFileSync(RESULTADOS, `${JSON.stringify({ item, estado, evidencia })}\n`)
  const todos: Record<string, unknown> = {}
  for (const linha of readFileSync(RESULTADOS, 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(linha) as { item: string }
    todos[r.item] = r
  }
  writeFileSync(join(RAIZ, 'resultado.json'), `${JSON.stringify(todos, null, 2)}\n`)
}

/** Roda o caso e registra o resultado; a falha leva o motivo ao `resultado.json` e reprova o teste. */
async function caso(item: string, evidencia: Json, corpo: () => Promise<void>) {
  try {
    await corpo()
    resultado(item, 'passou', evidencia)
  } catch (erro) {
    resultado(item, 'falhou', { ...evidencia, erro: limpar(String(erro)).slice(0, 2_000) })
    throw erro
  }
}

// ── Sessões.

let acesso: { contas: Contas; familia: string; admin: string } | null = null
// A rodada dura mais que os 15 minutos da sessão na borda. Renovar antes de
// iniciar outro fluxo, inclusive a aprovação da família na prova de sala.
let renovarEm = 0
async function entrar() {
  const agora = performance.now()
  if (acesso && agora < renovarEm) return acesso
  const contas = acesso?.contas ?? lerContas()
  if (!acesso) {
    for (const nome of [contas.adminPerfil.name, ...contas.criancas.map((c) => c.name)])
      nomesDosPerfis.push(nome)
  }
  acesso = {
    contas,
    familia: await entrarNaBorda(contas, contas.familia, 'familia'),
    admin: await entrarNaBorda(contas, contas.admin, 'admin'),
  }
  renovarEm = agora + 8 * 60_000
  return acesso
}
const nomesDosPerfis: string[] = []
/** As recusas de CSP e de CORS que o navegador escreveu no console (sem a consulta do endereço). */
const bloqueiosVistos: { t: number; quem: string; texto: string }[] = []
const codigosDaRodada: string[] = []

/** Tira da evidência o que identifica perfil, convite ou sala. */
function limpar(texto: string) {
  let saida = texto
  for (const nome of nomesDosPerfis) if (nome) saida = saida.split(nome).join('«perfil»')
  for (const codigo of codigosDaRodada) if (codigo) saida = saida.split(codigo).join('«código»')
  // Os hashes de 64 hexadecimais são as releases e os manifestos (públicos): ficam.
  return saida
    .replace(/[A-Za-z0-9_-]{40,}/g, (t) => (/^[0-9a-f]{64}$/.test(t) ? t : '«código»'))
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.\d+)?/gi, '«id»')
    .replace(/[0-9A-HJKMNP-TV-Z]{26}/g, '«id»')
}

/**
 * O código de acesso do aparelho pelo Auth; quando o Auth responde que a autoridade de estudo está
 * fora do ar agora (`STUDY_AUTHORITY_UNAVAILABLE`), pede de novo uma vez depois de 15 s.
 */
async function codigoComNovaTentativa(
  contas: Contas,
  token: string,
  perfil: Contas['adminPerfil'],
  quem: string,
) {
  try {
    return await codigoDeAcesso(contas, token, perfil, quem)
  } catch (erro) {
    if (!String(erro).includes('STUDY_AUTHORITY_UNAVAILABLE')) throw erro
    registrar('codigo-de-novo', { quem, erro: limpar(String(erro)).slice(0, 200) })
    await new Promise((ok) => setTimeout(ok, 15_000))
    return codigoDeAcesso(contas, token, perfil, quem)
  }
}

/** O perfil Kids da equipe (a prévia da equipe na staging), entrando pelo código de acesso. */
async function equipeNoKids(browser: Browser, quem = 'equipe') {
  const { contas, admin } = await entrar()
  const pessoa = await novaPessoa(browser, quem)
  await pessoa.contexto.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: contas.kids,
  })
  vigiarRede(pessoa)
  const entrarDeNovo = async () =>
    entrarNoKids(
      contas,
      pessoa,
      await codigoComNovaTentativa(contas, admin, contas.adminPerfil, quem),
    )
  relogar.set(pessoa.page, entrarDeNovo)
  await entrarDeNovo()
  return pessoa
}

/** "Teste Convidada": a criança comum de outra família (faixa Inventor). */
async function convidadaNoKids(browser: Browser) {
  const { contas, familia } = await entrar()
  const perfil = contas.criancas[1]
  if (!perfil) throw new Error('Falta a criança convidada nas contas de teste.')
  const pessoa = await novaPessoa(browser, 'convidada')
  vigiarRede(pessoa)
  const entrarDeNovo = async () =>
    entrarNoKids(contas, pessoa, await codigoComNovaTentativa(contas, familia, perfil, 'convidada'))
  relogar.set(pessoa.page, entrarDeNovo)
  await entrarDeNovo()
  return pessoa
}

/**
 * As respostas do BFF das salas e do Estúdio (método, caminho sem ids, status e o código do erro)
 * e os sockets da sala (origem, caminho sem ids e o fechamento): o que a tela resume numa frase.
 */
function vigiarRede(pessoa: Pessoa) {
  const caminho = (url: string) => {
    try {
      const u = new URL(url)
      return `${u.origin}${u.pathname}`.replace(/[0-9a-f-]{36}|[0-9A-Z]{26}/g, ':id')
    } catch {
      return '?'
    }
  }
  pessoa.page.on('response', (r) => {
    const url = r.url()
    // As gravações da conta (o projeto subindo para a nuvem): método, caminho e status.
    if (/\/api\/(criacoes|creations)\//.test(url) && r.request().method() !== 'GET') {
      const id = /\/([0-9A-HJKMNP-TV-Z]{26})(?:\/|$|\?)/.exec(url)?.[1]
      if (id && r.status() < 400) ultimoGravado.set(pessoa.page, id)
      registrar('gravacao', {
        quem: pessoa.quem,
        metodo: r.request().method(),
        caminho: caminho(url),
        status: r.status(),
      })
      return
    }
    if (!/\/api\/(multiplayer|studio|escola\/salas)\//.test(url)) return
    // A última sala criada por esta página (para encerrar se a tela falhar depois de entrar).
    if (/\/api\/multiplayer\/salas$/.test(new URL(url).pathname) && r.status() === 201)
      void r
        .json()
        .then((corpo: Json) => {
          const room = objeto(corpo?.room) ? corpo.room : null
          if (room?.roomId)
            ultimaSala.set(pessoa.page, {
              roomId: String(room.roomId),
              generation: Number(room.generation),
            })
        })
        .catch(() => undefined)
    const base = { quem: pessoa.quem, metodo: r.request().method(), caminho: caminho(url) }
    if (r.status() < 400) {
      if (/\/api\/multiplayer\//.test(url)) registrar('rede', { ...base, status: r.status() })
      return
    }
    void r
      .json()
      .then((corpo: Json) => {
        const erro = objeto(corpo?.error) ? corpo.error : {}
        registrar('rede', {
          ...base,
          status: r.status(),
          codigo: erro.code ?? null,
          mensagem: typeof erro.message === 'string' ? limpar(erro.message).slice(0, 300) : null,
          detalhe: objeto(erro.details) ? limpar(JSON.stringify(erro.details)).slice(0, 300) : null,
        })
      })
      .catch(() => registrar('rede', { ...base, status: r.status(), codigo: null }))
  })
  pessoa.page.on('console', (m) => {
    const texto = m.text()
    if (!/Content Security Policy|CORS policy/.test(texto)) return
    const limpo = limpar(texto.replace(/\?[^'"\s]*/g, '?…')).slice(0, 600)
    bloqueiosVistos.push({ t: Date.now(), quem: pessoa.quem, texto: limpo })
    registrar('bloqueio', { quem: pessoa.quem, texto: limpo })
  })
  pessoa.page.on('websocket', (ws) => {
    const inicio = Date.now()
    registrar('socket', { quem: pessoa.quem, caminho: caminho(ws.url()), evento: 'abriu' })
    ws.on('close', () =>
      registrar('socket', {
        quem: pessoa.quem,
        caminho: caminho(ws.url()),
        evento: 'fechou',
        durouMs: Date.now() - inicio,
      }),
    )
    ws.on('socketerror', (erro) =>
      registrar('socket', {
        quem: pessoa.quem,
        caminho: caminho(ws.url()),
        evento: 'erro',
        erro: String(erro).slice(0, 200),
      }),
    )
  })
}

// ── Evidência pela tela.

/** A foto sem o código da sala nem o convite (o artefato é público para quem vê o repositório). */
async function foto(page: Page, nome: string) {
  const esconder = (sim: boolean) =>
    page
      .evaluate((sim) => {
        for (const el of document.querySelectorAll<HTMLElement>(
          '[data-online-code],[data-online-invitation-code],[data-online-invitation-link],[data-online-code-input]',
        ))
          el.style.visibility = sim ? 'hidden' : ''
      }, sim)
      .catch(() => undefined)
  await esconder(true)
  await page
    .screenshot({ path: join(RAIZ, `${nome}.png`), fullPage: false })
    .catch((erro: unknown) => registrar('foto-falhou', { nome, erro: String(erro).slice(0, 200) }))
  await esconder(false)
}

async function evidenciar(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  await foto(page, nome)
  const tela = await page
    .locator('body')
    .innerText({ timeout: 5_000 })
    .catch(() => '')
  registrar('tela', {
    quem: pessoa.quem,
    nome,
    caminho: (() => {
      try {
        return new URL(page.url()).pathname.replace(/[0-9a-f-]{36}/g, ':id')
      } catch {
        return null
      }
    })(),
    tela: limpar(tela.replace(/\s+/g, ' ')).slice(0, 2_500),
    controles: (await controles(page).catch(() => [])).map(limpar).slice(0, 120),
    erros: pessoa.erros.slice(-20).map(limpar),
  })
}

const slug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 60)

/** Um passo medido; se falhar, a tela vai para o registro antes do erro subir. */
async function passo<T>(pessoa: Pessoa, nome: string, corpo: () => Promise<T>): Promise<T> {
  const inicio = performance.now()
  try {
    const valor = await corpo()
    registrar('passo', { quem: pessoa.quem, nome, ms: Math.round(performance.now() - inicio) })
    return valor
  } catch (erro) {
    registrar('passo-falhou', {
      quem: pessoa.quem,
      nome,
      ms: Math.round(performance.now() - inicio),
      erro: limpar(String(erro)).slice(0, 1_500),
    })
    await evidenciar(pessoa, `falha-${pessoa.quem}-${slug(nome)}`)
    throw erro
  }
}

const ms = (inicio: number) => Math.round(performance.now() - inicio)

// ── O Estúdio pela tela.

/** Abre a galeria do Estúdio e mede até "Novo projeto" estar na tela. */
async function abrirEstudio(page: Page, kids: string) {
  const inicio = performance.now()
  await page.goto(`${kids}/estudio`)
  const novo = page.getByRole('button', { name: 'Novo projeto' })
  const entrada = page.getByRole('textbox', { name: 'Código de acesso' })
  const naoAbriu = page.getByText('O Estúdio não abriu agora')
  // "O Estúdio não abriu agora" (a leitura do acesso falhou no servidor): "Tentar de novo", como a
  // criança, até duas vezes; cada vez fica no registro.
  for (let tentativa = 0; ; tentativa++) {
    await expect(novo.or(entrada).or(naoAbriu).first()).toBeVisible({ timeout: 90_000 })
    if (!(await naoAbriu.isVisible().catch(() => false)) || tentativa >= 2) break
    registrar('estudio-nao-abriu', { tentativa: tentativa + 1 })
    await page.waitForTimeout(10_000)
    await page.getByRole('button', { name: 'Tentar de novo' }).first().click()
  }
  // A sessão da criança caiu (as contas de teste são de todos os aceites): entra de novo pelo
  // código, uma vez, e o registro guarda que caiu.
  const refazer = relogar.get(page)
  if (!(await novo.isVisible().catch(() => false)) && refazer) {
    registrar('sessao-caiu', { caminho: new URL(page.url()).pathname })
    await refazer()
    await page.goto(`${kids}/estudio`)
  }
  await expect(novo).toBeVisible({ timeout: 90_000 })
  return ms(inicio)
}
const relogar = new WeakMap<Page, () => Promise<void>>()
/** O nome do projeto aberto no editor desta página (para reabrir depois de recarregar). */
const projetoAberto = new WeakMap<Page, string>()
const ultimaSala = new WeakMap<Page, { roomId: string; generation: number }>()
/** O id do último projeto que a página subiu para a conta (pelo caminho da gravação). */
const ultimoGravado = new WeakMap<Page, string>()

/** "Encerrar a sala" pelo BFF (o mesmo pedido do botão) para a última sala que a página criou. */
async function encerrarUltimaSala(page: Page) {
  const sala = ultimaSala.get(page)
  if (!sala) return null
  ultimaSala.delete(page)
  return page.evaluate(async ({ roomId, generation }) => {
    const sessao = document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
    const r = await fetch(`/api/multiplayer/salas/${roomId}/fim`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'idempotency-key': `aceite-${crypto.randomUUID()}`,
        ...(sessao ? { 'x-sz-session': sessao } : {}),
      },
      body: JSON.stringify({ generation }),
    })
    return r.status
  }, sala)
}

const editorAberto = (page: Page) => page.locator('.monaco-editor, .blocklySvg').first()

/**
 * "Novo projeto" > Python, pela janela real: a linguagem, o jeito (com blocos ou com código, se a
 * janela oferecer) e o ponto de partida. Devolve o jeito usado e os tempos.
 */
async function criarProjetoPython(
  pessoa: Pessoa,
  kids: string,
  pedido: { nome: string; jeito: 'blocos' | 'codigo'; ponto?: RegExp },
) {
  const { page } = pessoa
  return passo(pessoa, `criar ${pedido.nome}`, async () => {
    const galeria = await abrirEstudio(page, kids)
    await page.getByRole('button', { name: 'Novo projeto' }).click()
    const janela = page.getByRole('dialog')
    await expect(janela).toBeVisible()
    await janela.locator('input[name="new-project-name"]').fill(pedido.nome)
    const python = janela.getByRole('radio', { name: /^Python/ })
    const inicioDoPython = performance.now()
    await expect(python).toBeEnabled({ timeout: 90_000 })
    const pythonPronto = ms(inicioDoPython)
    await python.click()
    const codigo = janela.getByRole('radio', { name: 'Com código', exact: true })
    const blocos = janela.getByRole('radio', { name: 'Com blocos', exact: true })
    let jeito: 'blocos' | 'codigo' = pedido.jeito
    if (pedido.jeito === 'codigo') {
      if (await codigo.isVisible().catch(() => false)) await codigo.click()
      else jeito = 'blocos'
    } else if (await blocos.isVisible().catch(() => false)) await blocos.click()
    if (pedido.ponto) await janela.getByRole('button', { name: pedido.ponto }).click()
    const opcoes = (await controles(page, '[role="dialog"]')).map(limpar)
    const criar = janela.getByRole('button', { name: 'Criar e abrir', exact: true })
    await expect(criar).toBeEnabled({ timeout: 30_000 })
    const inicio = performance.now()
    await criar.click()
    await expect(editorAberto(page)).toBeVisible({ timeout: 120_000 })
    projetoAberto.set(page, pedido.nome)
    const criarAteEditor = ms(inicio)
    registrar('projeto-python-criado', {
      nome: pedido.nome,
      jeitoPedido: pedido.jeito,
      jeito,
      galeria,
      pythonPronto,
      criarAteEditor,
      opcoes,
    })
    return { jeito, galeria, pythonPronto, criarAteEditor }
  })
}

/** O modo Ponte (blocos e código lado a lado) do Python com blocos. */
async function irParaPonte(pessoa: Pessoa) {
  const { page } = pessoa
  await passo(pessoa, 'Ponte', async () => {
    await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
    await page.getByRole('button', { name: 'Ponte', exact: true }).click()
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 60_000 })
  })
}

/** "Mais opções" > "Mais blocos": a janela das extensões Python. */
async function abrirExtensoes(page: Page) {
  const janela = page.getByRole('dialog', { name: 'Extensões Python' })
  if (await janela.isVisible().catch(() => false)) return janela
  // A porta da caixa de blocos do Clássico: "+ Mais blocos", no fim das categorias.
  const daCaixa = page.locator('button.sz-more-blocks')
  // A outra porta: o painel "Mais opções" da barra (abre e fecha no mesmo botão).
  const doPainel = page
    .getByRole('complementary', { name: 'Mais opções' })
    .getByRole('button', { name: 'Mais blocos', exact: true })
  const visivel = (alvo: Locator, prazo: number) =>
    alvo
      .first()
      .waitFor({ state: 'visible', timeout: prazo })
      .then(() => true)
      .catch(() => false)
  if (await visivel(daCaixa, 20_000)) await daCaixa.first().click()
  else {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      if (!(await doPainel.isVisible().catch(() => false)))
        await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
      if (await visivel(doPainel, 10_000)) break
      registrar('mais-opcoes-sem-mais-blocos', {
        tentativa,
        controles: (await controles(page)).map(limpar).slice(0, 80),
      })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(2_000)
    }
    await doPainel.click()
  }
  await expect(janela).toBeVisible({ timeout: 30_000 })
  return janela
}

/** O Worker de staging naquele instante: status, CORS e tempo de cada arquivo que o editor pede. */
async function sondarWorker(kids: string) {
  const sha = ESCOLA.manifestSha256
  const saida: Json = {}
  for (const [nome, caminho, origem] of [
    ['implantacao', `/v1/runtime-deployments/${sha}`, kids],
    ['frame.html', `/v1/runtimes/${sha}/frame.html`, kids],
    ['frame.mjs', `/v1/runtimes/${sha}/frame.mjs`, 'null'],
    ['analysis-frame.mjs', `/v1/runtimes/${sha}/analysis-frame.mjs`, 'null'],
  ] as const) {
    const inicio = performance.now()
    try {
      const r = await fetch(`${WORKER}${caminho}`, {
        headers: { origin: origem },
        signal: AbortSignal.timeout(20_000),
      })
      await r.arrayBuffer()
      saida[nome] = {
        status: r.status,
        cors: r.headers.get('access-control-allow-origin'),
        ms: ms(inicio),
      }
    } catch (erro) {
      saida[nome] = { erro: String(erro).slice(0, 120), ms: ms(inicio) }
    }
  }
  return saida
}

/**
 * Espera o editor Python ficar pronto para a caixa de blocos: sem "Atualizando os blocos a partir
 * do código…" e sem "O analisador demorou demais para iniciar." (enquanto isso a caixa fica
 * inerte). No analisador que demorou, aperta "Tentar de novo" como a criança faria (até duas
 * vezes); na Ponte que não termina, recarrega e reabre o projeto uma vez. Cada vez fica no registro,
 * com a sonda do Worker naquele instante.
 */
async function blocosProntos(pessoa: Pessoa) {
  const { page } = pessoa
  // A janela das extensões aberta deixa a caixa de blocos por trás: fecha antes de conferir.
  await fecharExtensoes(page)
  const kids = new URL(page.url()).origin
  const atualizando = page.getByText('Atualizando os blocos a partir do código…').first()
  const demorou = page.getByText('O analisador demorou demais para iniciar.').first()
  const pronto = () =>
    page
      .locator('button.sz-more-blocks')
      .first()
      .evaluate((el) => !el.closest('[inert]'))
      .catch(() => false)
  let tentativas = 0
  let recarregou = false
  const inicio = performance.now()
  while (performance.now() - inicio < 240_000) {
    if (
      (await pronto()) &&
      !(await atualizando.isVisible().catch(() => false)) &&
      !(await demorou.isVisible().catch(() => false))
    )
      return
    if ((await demorou.isVisible().catch(() => false)) && tentativas < 2) {
      tentativas++
      registrar('analisador-demorou', {
        quem: pessoa.quem,
        tentativa: tentativas,
        worker: await sondarWorker(kids),
        erros: pessoa.erros.slice(-6).map(limpar),
      })
      await page.getByRole('button', { name: 'Tentar de novo' }).first().click()
      await page.waitForTimeout(3_000)
      continue
    }
    if (!recarregou && performance.now() - inicio > 90_000) {
      recarregou = true
      registrar('blocos-presos', {
        quem: pessoa.quem,
        worker: await sondarWorker(kids),
        bloqueios: bloqueiosVistos.slice(-6).map((b) => `${b.quem}: ${b.texto}`),
        erros: pessoa.erros.slice(-8).map(limpar),
      })
      await page.reload()
      const nome = projetoAberto.get(page)
      const naGaleria = nome ? page.getByRole('button', { name: `Abrir: ${nome}` }).first() : null
      await expect(naGaleria ? editorAberto(page).or(naGaleria) : editorAberto(page)).toBeVisible({
        timeout: 90_000,
      })
      if (
        naGaleria &&
        !(await editorAberto(page)
          .isVisible()
          .catch(() => false))
      )
        await naGaleria.click()
      await expect(editorAberto(page)).toBeVisible({ timeout: 90_000 })
      continue
    }
    await page.waitForTimeout(1_000)
  }
  const tela = (
    await page
      .locator('body')
      .innerText()
      .catch(() => '')
  ).replace(/\s+/g, ' ')
  throw new Error(
    `O editor Python não ficou pronto em 4 min (analisador ${tentativas} vez(es) de novo, recarregou: ${recarregou}): ${limpar(tela).slice(0, 300)}`,
  )
}

/** Instala uma extensão pela janela (o botão "Instalar <nome>" ou "Trocar para <nome>"). */
async function instalar(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `instalar ${nome}`, async () => {
    await blocosProntos(pessoa)
    const janela = await abrirExtensoes(page)
    const remover = janela.getByRole('button', { name: `Remover ${nome}`, exact: true })
    if (await remover.isVisible().catch(() => false)) return 0
    const botao = janela
      .getByRole('button', { name: `Instalar ${nome}`, exact: true })
      .or(janela.getByRole('button', { name: `Trocar para ${nome}`, exact: true }))
    const inicio = performance.now()
    await botao.click()
    await expect(remover).toBeVisible({ timeout: 90_000 })
    return ms(inicio)
  })
}

async function fecharExtensoes(page: Page) {
  const janela = page.getByRole('dialog', { name: 'Extensões Python' })
  if (!(await janela.isVisible().catch(() => false))) return
  await janela
    .getByRole('button', { name: /^Fechar/ })
    .first()
    .click()
  await expect(janela).toBeHidden({ timeout: 15_000 })
}

/**
 * Escreve o programa no editor de código (Monaco) como quem cola: seleciona tudo e cola com
 * Ctrl+V. Se a colagem do sistema não chegar ao editor, cola pelo evento de colar do próprio campo.
 */
async function escreverCodigo(pessoa: Pessoa, fonte: string) {
  const { page } = pessoa
  return passo(pessoa, 'escrever o programa', async () => {
    const editor = page.locator('.monaco-editor').first()
    await expect(editor).toBeVisible({ timeout: 60_000 })
    const linhas = fonte.split('\n').filter((l) => l.trim())
    const primeira = (linhas[0] ?? '').trim().slice(0, 40)
    const ultima = (linhas.at(-1) ?? '').trim().slice(0, 40)
    const conferir = async () => {
      await page.keyboard.press('Control+Home')
      const comeco = await editor.locator('.view-lines').innerText()
      await page.keyboard.press('Control+End')
      await page.waitForTimeout(300)
      const fim = await editor.locator('.view-lines').innerText()
      const normal = (t: string) => t.replace(/\s+/g, ' ')
      return normal(comeco).includes(normal(primeira)) && normal(fim).includes(normal(ultima))
    }
    await editor.locator('.view-lines').click({ position: { x: 40, y: 10 } })
    await page.keyboard.press('Control+a')
    let jeito = 'ctrl+v'
    const copiou = await page
      .evaluate((texto) => navigator.clipboard.writeText(texto).then(() => true), fonte)
      .catch(() => false)
    if (copiou) await page.keyboard.press('Control+v')
    await page.waitForTimeout(800)
    if (!copiou || !(await conferir())) {
      jeito = 'evento-de-colar'
      await editor.locator('.view-lines').click({ position: { x: 40, y: 10 } })
      await page.keyboard.press('Control+a')
      await editor
        .locator('textarea')
        .first()
        .evaluate((campo, texto) => {
          const dados = new DataTransfer()
          dados.setData('text/plain', texto)
          campo.dispatchEvent(
            new ClipboardEvent('paste', { clipboardData: dados, bubbles: true, cancelable: true }),
          )
        }, fonte)
      await page.waitForTimeout(800)
    }
    const conferido = await conferir()
    registrar('programa-escrito', { jeito, linhas: linhas.length, conferido })
    if (!conferido) throw new Error('O programa não chegou inteiro ao editor.')
    await page.keyboard.press('Control+s')
    return jeito
  })
}

/** Cada quadro da página (o executor Python roda em quadros do Worker), sem o documento principal. */
function quadros(page: Page) {
  return page.frames().filter((f) => f !== page.mainFrame())
}

/**
 * Conta os pixels de cada cor nos canvas de um quadro (WebGL copiado para um canvas 2D; o Raylib
 * preserva o quadro pintado) e o centro deles. Folga por canal só para a conversão de cor.
 */
async function pixelsNoQuadro(quadro: Frame, cores: [number, number, number][], folga = 6) {
  return quadro
    .evaluate(
      ({ cores, folga }) =>
        cores.map((rgb) => {
          let x = 0
          let y = 0
          let n = 0
          for (const canvas of document.querySelectorAll('canvas')) {
            if (!canvas.width || !canvas.height) continue
            const copia = document.createElement('canvas')
            copia.width = canvas.width
            copia.height = canvas.height
            const ctx = copia.getContext('2d')
            if (!ctx) continue
            try {
              ctx.drawImage(canvas, 0, 0)
            } catch {
              continue
            }
            const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data
            for (let i = 0; i < d.length; i += 4)
              if (
                Math.abs((d[i] ?? 0) - rgb[0]) <= folga &&
                Math.abs((d[i + 1] ?? 0) - rgb[1]) <= folga &&
                Math.abs((d[i + 2] ?? 0) - rgb[2]) <= folga &&
                d[i + 3] === 255
              ) {
                const p = i / 4
                x += p % canvas.width
                y += Math.floor(p / canvas.width)
                n++
              }
          }
          return { n, x: n ? x / n : 0, y: n ? y / n : 0 }
        }),
      { cores, folga },
    )
    .catch(() => cores.map(() => ({ n: 0, x: 0, y: 0 })))
}

/** O quadro (entre os dados) com mais pixels da cor, e o centro dela nele. */
async function ondeEstaACor(lista: Frame[], rgb: [number, number, number]) {
  let melhor: { quadro: Frame; n: number; x: number; y: number } | null = null
  for (const quadro of lista) {
    const [r] = await pixelsNoQuadro(quadro, [rgb], 3)
    if (r && r.n > 8 && (!melhor || r.n > melhor.n)) melhor = { quadro, ...r }
  }
  return melhor
}

/** O quadro de um iframe e todos os quadros dentro dele. */
async function quadrosDe(iframe: Locator) {
  const handle = await iframe.elementHandle()
  const raiz = await handle?.contentFrame()
  if (!raiz) return []
  const todos: Frame[] = []
  const andar = (f: Frame) => {
    todos.push(f)
    for (const filho of f.childFrames()) andar(filho)
  }
  andar(raiz)
  return todos
}

/** Clica no canvas do jogo dentro da tela (o teclado do Turtle escuta o canvas), ou no quadro. */
async function focarTela(tela: Locator) {
  const lista = await quadrosDe(tela)
  for (const quadro of [...lista].reverse()) {
    const canvas = quadro.locator('canvas').first()
    if ((await canvas.count().catch(() => 0)) > 0) {
      await canvas.click({ position: { x: 5, y: 5 }, timeout: 10_000 }).catch(() => undefined)
      return
    }
  }
  await tela.click({ position: { x: 6, y: 6 } })
}

/** Abre a aba das mensagens do programa (a saída do `print`), se ainda não estiver aberta. */
async function abrirMensagens(page: Page) {
  const aba = page.getByRole('tab', { name: 'Mensagens do programa', exact: true })
  if (await aba.isVisible().catch(() => false)) {
    if ((await aba.getAttribute('aria-selected')) !== 'true') await aba.click()
    return 'aba'
  }
  await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
  const item = page
    .getByRole('button', { name: /^(Mensagens do programa|Console)$/ })
    .or(page.getByRole('menuitem', { name: /^(Mensagens do programa|Console)$/ }))
    .first()
  await item.click()
  if (await aba.isVisible().catch(() => false))
    if ((await aba.getAttribute('aria-selected')) !== 'true') await aba.click()
  return 'menu'
}

/** "Rodar" e a prova da execução: o texto do `print` nas mensagens e as cores no quadro. */
async function rodarEConferir(
  pessoa: Pessoa,
  marcador: string,
  cores: { rgb: [number, number, number]; minimo: number }[],
) {
  const { page } = pessoa
  // "Rodar" e a conferência; se o ambiente Python não subir, a criança aperta "Rodar de novo" uma
  // vez (fica no registro, com a sonda do Worker naquele instante).
  try {
    return await rodarUmaVez(pessoa, marcador, cores)
  } catch (erro) {
    registrar('rodar-de-novo', {
      quem: pessoa.quem,
      marcador,
      erro: limpar(String(erro)).slice(0, 300),
      tela: limpar(
        (
          (await page
            .locator('body')
            .innerText()
            .catch(() => '')) ?? ''
        ).replace(/\s+/g, ' '),
      ).slice(0, 400),
      worker: await sondarWorker(new URL(page.url()).origin),
    })
    return { ...(await rodarUmaVez(pessoa, marcador, cores)), segundaVez: true }
  }
}

async function rodarUmaVez(
  pessoa: Pessoa,
  marcador: string,
  cores: { rgb: [number, number, number]; minimo: number }[],
) {
  const { page } = pessoa
  return passo(pessoa, `rodar ${marcador}`, async () => {
    const inicio = performance.now()
    await page
      .getByRole('button', { name: /^(Rodar|Rodar de novo)$/ })
      .first()
      .click()
    // O quadro do executor vem do Worker de staging (a página da release que o Members autorizou).
    await expect
      .poll(() => quadros(page).some((f) => f.url().startsWith(WORKER)), { timeout: 120_000 })
      .toBe(true)
    const ateQuadro = ms(inicio)
    const mensagens = await abrirMensagens(page)
    // A linha do `print` nas mensagens (fora do editor de código, onde o texto está entre aspas).
    await expect
      .poll(
        () =>
          page.evaluate((texto) => {
            for (const el of document.querySelectorAll<HTMLElement>('body *')) {
              if (el.closest('.monaco-editor') || el.children.length > 0) continue
              if (el.textContent?.trim() !== texto) continue
              const r = el.getBoundingClientRect()
              if (r.width > 0 && r.height > 0) return true
            }
            return false
          }, marcador),
        { timeout: 240_000, intervals: [1_000, 2_000] },
      )
      .toBe(true)
    const ateSaida = ms(inicio)
    let medida: { n: number }[] = []
    await expect
      .poll(
        async () => {
          const somas = cores.map(() => 0)
          for (const f of quadros(page)) {
            const r = await pixelsNoQuadro(
              f,
              cores.map((c) => c.rgb),
            )
            r.forEach((v, i) => {
              somas[i] = (somas[i] ?? 0) + v.n
            })
          }
          medida = somas.map((n) => ({ n }))
          return cores.every((c, i) => (somas[i] ?? 0) >= c.minimo)
        },
        { timeout: 120_000, intervals: [1_000, 2_000, 3_000] },
      )
      .toBe(true)
    const atePixels = ms(inicio)
    const origens = [
      ...new Set(
        quadros(page)
          .map((f) => {
            try {
              return new URL(f.url()).origin
            } catch {
              return null
            }
          })
          .filter(Boolean),
      ),
    ]
    return { ateQuadro, ateSaida, atePixels, mensagens, pixels: medida, origens }
  })
}

// ── A sala online pela tela (aba "Quatro jogadores" > "Sala online da equipe").

const salaDaEquipe = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const estadoDaSala = (page: Page) => salaDaEquipe(page).locator('[data-online-status]')

async function faseDaSala(page: Page) {
  return salaDaEquipe(page)
    .getAttribute('data-phase', { timeout: 2_000 })
    .catch(() => null)
}

/** Espera a fase da sala; se ela parar em "failed", a falha traz a frase e o detalhe da tela. */
async function esperarFase(page: Page, fase: string, prazo: number) {
  const inicio = performance.now()
  while (performance.now() - inicio < prazo) {
    const agora = await faseDaSala(page)
    if (agora === fase) return ms(inicio)
    if (agora === 'failed') break
    await page.waitForTimeout(500)
  }
  const frase = await estadoDaSala(page)
    .textContent({ timeout: 2_000 })
    .catch(() => null)
  const detalhe = await salaDaEquipe(page)
    .locator('details pre')
    .textContent({ timeout: 1_000 })
    .catch(() => null)
  throw new Error(
    `A sala não chegou a "${fase}" (fase ${await faseDaSala(page)}): ${frase ?? '(sem frase)'} ${detalhe ?? ''}`,
  )
}

/**
 * "Abrir a sala online" até o saguão. Uma nova tentativa só quando a recusa é a sala que a equipe
 * ainda hospeda (a reserva de uma tentativa anterior vence em 30 s, `seatReservationMs`); qualquer
 * outra recusa é a falha, com a frase da tela.
 */
async function abrirSalaDaEquipe(page: Page) {
  const painel = salaDaEquipe(page)
  const tentativas: string[] = []
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    await painel.getByRole('button', { name: 'Abrir a sala online' }).click()
    try {
      await esperarFase(page, 'lobby', 300_000)
      return tentativas
    } catch (erro) {
      const frase = limpar(String(erro)).slice(0, 400)
      tentativas.push(frase)
      const reserva = frase.includes('Você já hospeda uma sala')
      // A cópia da nuvem ainda sem o Multiplayer: o servidor lê o projeto guardado na conta.
      const copiaAntiga =
        frase.includes('ainda não abre a sala online') &&
        !tentativas.slice(0, -1).some((t) => t.includes('ainda não abre a sala online'))
      if (!reserva && !copiaAntiga) throw erro
      await page.waitForTimeout(reserva ? 40_000 : 30_000)
    }
  }
  throw new Error(`A sala não abriu em três tentativas: ${tentativas.join(' | ')}`)
}

/** A aba "Quatro jogadores" do editor (laboratório da equipe, com o Multiplayer instalado). */
async function abrirQuatroJogadores(pessoa: Pessoa) {
  const { page } = pessoa
  return passo(pessoa, 'aba Quatro jogadores', async () => {
    const aba = page.getByRole('tab', { name: 'Quatro jogadores', exact: true })
    const apareceu = await aba
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => true)
      .catch(() => false)
    if (!apareceu) {
      const abas = (await controles(page)).filter((c) => c.startsWith('tab: '))
      throw new Error(
        `O editor não mostra a aba "Quatro jogadores" (rota ${new URL(page.url()).pathname.replace(/[0-9A-Z]{26}/g, ':id')}; abas: ${abas.join(', ')}).`,
      )
    }
    if ((await aba.getAttribute('aria-selected')) !== 'true') await aba.click()
    return aba
  })
}

/** A tela do jogo da criança na página da sala (`/sala/<id>`), e o lugar dela ("Jogador N"). */
async function lugarDaCrianca(page: Page) {
  const rotulo = page
    .getByRole('complementary', { name: 'Partida' })
    .locator('section', { has: page.getByRole('heading', { name: 'Você', exact: true }) })
    .locator('strong')
  await expect(rotulo).toHaveText(/^Jogador \d$/, { timeout: 60_000 })
  return Number(((await rotulo.textContent()) ?? '').replace('Jogador ', ''))
}

/**
 * "Abrir as quatro telas" de um projeto Python: as quatro vagas jogam no próprio computador, cada
 * tela num quadro protegido do executor. Cada tela mostra o personagem da sua vaga (a cor dela), e
 * a seta na tela do Jogador 1 move o personagem dele na tela do Jogador 2.
 */
async function quatroTelasPython(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `quatro telas ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const inicio = performance.now()
    await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
    const janela = page.getByRole('dialog', { name: 'Testar com quatro jogadores' })
    await expect(janela).toBeVisible({ timeout: 30_000 })
    const fase = janela.locator('[role="status"][data-phase]')
    await expect(fase).toHaveAttribute('data-phase', /playing|failed/, { timeout: 240_000 })
    if ((await fase.getAttribute('data-phase')) !== 'playing')
      throw new Error(`O laboratório parou: ${limpar((await janela.textContent()) ?? '')}`)
    const ateJogando = ms(inicio)
    await expect(janela.locator('iframe[data-player]')).toHaveCount(4)
    const tela = (vaga: number) => page.locator(`iframe[data-player="${vaga}"]`)
    const vistas: Record<number, boolean> = {}
    await expect
      .poll(
        async () => {
          for (const vaga of [1, 2, 3, 4]) {
            if (vistas[vaga]) continue
            const cor = CORES_DAS_VAGAS[vaga]
            if (cor) vistas[vaga] = Boolean(await ondeEstaACor(await quadrosDe(tela(vaga)), cor))
          }
          return [1, 2, 3, 4].filter((v) => vistas[v])
        },
        { timeout: 180_000, intervals: [1_000, 2_000, 3_000] },
      )
      .toEqual([1, 2, 3, 4])
    const ateQuatroPersonagens = ms(inicio)
    const cor1 = CORES_DAS_VAGAS[1] ?? VERMELHO
    const antes = await ondeEstaACor(await quadrosDe(tela(2)), cor1)
    let teclaAteOutraTela: number | null = null
    if (antes) {
      await focarTela(tela(1))
      const t0 = performance.now()
      await page.keyboard.down('ArrowRight')
      try {
        await expect
          .poll(
            async () =>
              Math.abs(
                ((await pixelsNoQuadro(antes.quadro, [cor1], 3))[0]?.x ?? antes.x) - antes.x,
              ),
            { timeout: 30_000, intervals: [200, 300, 500] },
          )
          .toBeGreaterThan(4)
        teclaAteOutraTela = ms(t0)
      } finally {
        await page.keyboard.up('ArrowRight')
      }
    } else throw new Error('A tela do Jogador 2 não mostra o personagem do Jogador 1.')
    await foto(page, `quatro-telas-${slug(nome)}`)
    await janela.getByRole('button', { name: 'Encerrar' }).click()
    await expect(page.locator('iframe[data-player]')).toHaveCount(0, { timeout: 30_000 })
    return { ateJogando, ateQuatroPersonagens, teclaAteOutraTela }
  })
}

/**
 * O caso inteiro de uma sala Python pela tela: a equipe cria o projeto, instala o motor e o
 * Multiplayer, escreve o programa do laboratório, abre a sala na aba "Quatro jogadores" e gera o
 * convite; a convidada (outra família) abre o link do convite no app Kids, pede, o responsável dela
 * deixa e a equipe aprova; as duas ficam prontas, a partida começa e as duas jogam.
 */
async function salaPython(
  browser: Browser,
  motor: { chave: 'main.py' | 'raylib2d' | 'raylib3d'; nome: string; extensao?: string },
  minutos: number,
) {
  const { contas } = await entrar()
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
  )[motor.chave]
  if (!fonte) throw new Error(`Sem o programa do laboratório para ${motor.nome}.`)
  const tempos: Json = {}
  const evidencia: Json = { motor: motor.nome, tempos }
  const equipe = await equipeNoKids(browser)
  const convidada = await convidadaNoKids(browser)
  let aberta = false
  try {
    const criado = await criarProjetoPython(equipe, contas.kids, {
      nome: `Aceite sala ${motor.nome} ${RODADA}`,
      jeito: 'blocos',
      ...(motor.extensao ? {} : { ponto: /^Desenho com a tartaruga/ }),
    })
    tempos.criarAteEditor = criado.criarAteEditor
    await irParaPonte(equipe)
    if (motor.extensao) tempos.instalarMotor = await instalar(equipe, motor.extensao)
    tempos.instalarMultiplayer = await instalar(equipe, 'Multiplayer')
    await fecharExtensoes(equipe.page)
    evidencia.colagem = await escreverCodigo(equipe, fonte)
    // A sala nasce do projeto guardado na conta ("Salve e espere o projeto subir para a conta
    // antes de abrir"): espera "Guardado", volta à galeria (a saída sobe o projeto) e reabre.
    const nome = `Aceite sala ${motor.nome} ${RODADA}`
    tempos.ateGuardado = await passo(equipe, 'guardar e reabrir', async () => {
      const inicio = performance.now()
      await expect(equipe.page.getByText('Guardado', { exact: true }).first()).toBeVisible({
        timeout: 120_000,
      })
      const ateGuardado = ms(inicio)
      await equipe.page.getByRole('button', { name: 'Voltar para Meus projetos' }).click()
      await expect(equipe.page.getByRole('button', { name: 'Novo projeto' })).toBeVisible({
        timeout: 60_000,
      })
      await equipe.page.waitForTimeout(5_000)
      await equipe.page
        .getByRole('button', { name: `Abrir: ${nome}` })
        .first()
        .click()
      await expect(editorAberto(equipe.page)).toBeVisible({ timeout: 90_000 })
      return ateGuardado
    })
    const partes: Record<string, { estado: Estado; erro?: string }> = {}
    evidencia.partes = partes
    const parte = async (nome: string, corpo: () => Promise<unknown>) => {
      try {
        evidencia[nome] = (await corpo()) ?? true
        partes[nome] = { estado: 'passou' }
      } catch (erro) {
        partes[nome] = { estado: 'falhou', erro: limpar(String(erro)).slice(0, 800) }
        const medida = (erro as { medida?: unknown }).medida
        if (medida) evidencia[nome] = medida
      }
    }
    const desde = Date.now()
    // O id do projeto aberto: o endereço do editor, a última gravação da página ou a galeria.
    const projetoId =
      new URL(equipe.page.url()).searchParams.get('projeto') ??
      (await idGuardado(equipe.page, nome)) ??
      ultimoGravado.get(equipe.page) ??
      null
    evidencia.idDoProjeto = projetoId ? 'achado' : 'não achado'
    if (projetoId) mascarar(projetoId)

    // 1. As quatro telas do laboratório, no próprio computador (sem rede).
    await parte('quatroTelas', () => quatroTelasPython(equipe, motor.nome))

    // 2. A sala online pela tela: a equipe abre na aba "Quatro jogadores" e a convidada entra
    // pelo link do convite no app Kids.
    await parte('salaPelaTela', async () => {
      await abrirQuatroJogadores(equipe)
      const painel = salaDaEquipe(equipe.page)
      await expect(painel).toBeVisible({ timeout: 30_000 })

      const inicioDaSala = performance.now()
      evidencia.tentativasDeAbrir = await passo(equipe, 'abrir a sala online', () =>
        abrirSalaDaEquipe(equipe.page),
      )
      aberta = true
      tempos.abrirAteSala = ms(inicioDaSala)
      evidencia.abertaUtc = new Date().toISOString()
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
        const request = objeto(corpo?.request) ? corpo.request : {}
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
        await expect(
          convidada.page.getByRole('heading', { name: 'Você está na sala' }),
        ).toBeVisible({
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

      // As duas telas mostram as duas peças: a da equipe (Jogador 1) e a da convidada.
      const vaga = await lugarDaCrianca(convidada.page)
      evidencia.vagaDaConvidada = vaga
      const telaDaCrianca = convidada.page
        .getByRole('region', { name: 'Jogo' })
        .locator('iframe[data-online-screen]')
      const telaDaEquipe = painel.locator('iframe[data-online-screen]')
      const corDaEquipe = CORES_DAS_VAGAS[1]!
      const corDaCrianca = CORES_DAS_VAGAS[vaga]!
      const inicioDasPecas = performance.now()
      await passo(convidada, 'as duas peças na tela da convidada', async () => {
        await expect(telaDaCrianca).toHaveCount(1, { timeout: 180_000 })
        await expect
          .poll(
            async () => {
              const qs = await quadrosDe(telaDaCrianca)
              return [
                Boolean(await ondeEstaACor(qs, corDaEquipe)),
                Boolean(await ondeEstaACor(qs, corDaCrianca)),
              ]
            },
            { timeout: 240_000, intervals: [1_000, 2_000, 3_000] },
          )
          .toEqual([true, true])
      })
      await passo(equipe, 'as duas peças na tela da equipe', async () => {
        await expect(telaDaEquipe).toHaveCount(1, { timeout: 120_000 })
        await expect
          .poll(
            async () => {
              const qs = await quadrosDe(telaDaEquipe)
              return [
                Boolean(await ondeEstaACor(qs, corDaEquipe)),
                Boolean(await ondeEstaACor(qs, corDaCrianca)),
              ]
            },
            { timeout: 240_000, intervals: [1_000, 2_000, 3_000] },
          )
          .toEqual([true, true])
      })
      tempos.jogandoAteAsDuasPecas = ms(inicioDasPecas)
      await foto(equipe.page, `sala-${slug(motor.nome)}-equipe`)
      await foto(convidada.page, `sala-${slug(motor.nome)}-convidada`)

      // O teclado da convidada move a peça dela na tela da equipe (o servidor confirma).
      const moverNaTelaDaEquipe = async (
        quem: Pessoa,
        tela: Locator,
        cor: [number, number, number],
      ) => {
        const antes = await ondeEstaACor(await quadrosDe(telaDaEquipe), cor)
        if (!antes) throw new Error('A peça sumiu da tela da equipe.')
        await focarTela(tela)
        const inicio = performance.now()
        await quem.page.keyboard.down('ArrowRight')
        try {
          await expect
            .poll(
              async () =>
                Math.abs(
                  ((await pixelsNoQuadro(antes.quadro, [cor], 3))[0]?.x ?? antes.x) - antes.x,
                ),
              { timeout: 30_000, intervals: [200, 300, 500] },
            )
            .toBeGreaterThan(4)
        } finally {
          await quem.page.keyboard.up('ArrowRight')
        }
        return ms(inicio)
      }
      tempos.teclaDaConvidadaAteTelaDaEquipe = await passo(
        convidada,
        'a convidada move a peça',
        () => moverNaTelaDaEquipe(convidada, telaDaCrianca, corDaCrianca),
      )

      // Jogam por alguns minutos: as duas apertam teclas, e a cada 2 s a tela diz como está a sala.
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
        if (rodada % 5 === 0) {
          const quem = rodada % 10 === 0 ? convidada : equipe
          const tela = quem === convidada ? telaDaCrianca : telaDaEquipe
          await focarTela(tela).catch(() => undefined)
          const tecla = rodada % 20 < 10 ? 'ArrowLeft' : 'ArrowRight'
          await quem.page.keyboard.down(tecla)
          await quem.page.waitForTimeout(400)
          await quem.page.keyboard.up(tecla)
        }
        rodada++
        await equipe.page.waitForTimeout(2_000)
      }
      evidencia.partida = { minutos, quedas, amostras }
      if ((await faseDaSala(equipe.page)) !== 'playing')
        throw new Error(`A partida não seguiu até o fim: fase ${await faseDaSala(equipe.page)}.`)
      // Depois de minutos de jogo, as duas peças continuam nas duas telas.
      for (const [tela, quem] of [
        [telaDaEquipe, 'equipe'],
        [telaDaCrianca, 'convidada'],
      ] as const) {
        const qs = await quadrosDe(tela)
        const pecas = [
          Boolean(await ondeEstaACor(qs, corDaEquipe)),
          Boolean(await ondeEstaACor(qs, corDaCrianca)),
        ]
        if (!pecas.every(Boolean))
          throw new Error(`No fim, a tela da ${quem} não mostra as duas peças: ${pecas}.`)
      }
      tempos.teclaDaConvidadaNoFim = await moverNaTelaDaEquipe(
        convidada,
        telaDaCrianca,
        corDaCrianca,
      )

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
    })
    evidencia.bloqueios = [
      ...new Set(bloqueiosVistos.filter((b) => b.t >= desde).map((b) => `${b.quem}: ${b.texto}`)),
    ].slice(0, 10)
    // A sala que ficou aberta pela tela fecha antes da prova pela borda (uma sala por anfitrião).
    if (aberta) {
      await salaDaEquipe(equipe.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 10_000 })
        .catch(() => undefined)
      aberta = false
      await equipe.page.waitForTimeout(5_000)
    }
    if (partes.salaPelaTela?.estado === 'falhou')
      evidencia.encerrarDepoisDaFalha = await encerrarUltimaSala(equipe.page).catch((e) =>
        limpar(String(e)).slice(0, 200),
      )

    // 3. A mesma sala pela borda pública com o host oficial do navegador (a prova de sala da
    // staging): duas pessoas, a equipe e a convidada, jogando pelos minutos pedidos.
    await parte('salaPelaBorda', async () => {
      if (!projetoId) throw new Error('O id do projeto guardado não foi achado na galeria.')
      await abrirEstudio(equipe.page, contas.kids)
      return provaDeSala(
        equipe,
        convidada,
        projetoId,
        minutos,
        `sala-${slug(motor.nome)}.jsonl`,
        motor.chave === 'raylib3d' ? '3d' : '2d',
      )
    })
    evidencia.errosDasPaginas = {
      equipe: equipe.erros.slice(-10).map(limpar),
      convidada: convidada.erros.slice(-10).map(limpar),
    }
    return evidencia
  } catch (erro) {
    evidencia.tempos = tempos
    throw Object.assign(new Error(String(erro)), { evidencia })
  } finally {
    if (aberta) {
      evidencia.fechadaUtc = new Date().toISOString()
      await salaDaEquipe(equipe.page)
        .getByRole('button', { name: 'Encerrar a sala' })
        .click({ timeout: 10_000 })
        .catch(() => undefined)
    }
    await equipe.contexto.close().catch(() => undefined)
    await convidada.contexto.close().catch(() => undefined)
  }
}

// ── O que o Members autoriza (pergunta do editor) e o Worker serve.

function politicas(dados: Json | null) {
  const catalogo = objeto(dados?.catalog) ? dados.catalog : null
  return ((catalogo?.releases as Json[] | undefined) ?? []).map((p) => {
    const runtime = objeto(p.runtime) ? p.runtime : {}
    return { releaseId: runtime.releaseId, manifest: runtime.manifestSha256, status: p.status }
  })
}

/** O projeto Turtle de referência do curso arquivado "A Tartaruga", fixado numa release. */
function sujeitoTurtle(release: { releaseId: string; manifestSha256: string } | null) {
  const arquivo = join(
    RAIZ_DO_REPO,
    'docs/aulas-interativas/arquivados/a-tartaruga/tartaruga-aula-1.szproject.json',
  )
  const projeto = JSON.parse(readFileSync(arquivo, 'utf8')) as Json & {
    runtime: Json
    python: Json & { dependencyLock: Json }
    installedExtensions: Json[]
  }
  const runtime = release
    ? { profileId: 'python-browser', ...release }
    : (projeto.runtime as { profileId: string; releaseId: string; manifestSha256: string })
  return {
    formatVersion: 3,
    id: projeto.id,
    programmingLanguage: 'python',
    kind: projeto.kind,
    mode: projeto.mode,
    runtime,
    installedExtensions: projeto.installedExtensions.map(({ id, version }) => ({ id, version })),
    python: {
      ...projeto.python,
      dependencyLock: {
        ...projeto.python.dependencyLock,
        runtimeManifestSha256: runtime.manifestSha256,
      },
    },
    requirements: '',
  }
}

// ── Os casos.

test.describe.configure({ mode: 'default' })

test('0. o Worker serve as releases e o Members autoriza a execução Python em cada uma', async () => {
  test.setTimeout(5 * 60_000)
  const { contas, admin } = await entrar()
  const worker: Json = {}
  const execucao: Json = {}
  await caso('0-worker-e-members', { worker, execucao }, async () => {
    for (const [nome, caminho] of [
      ['healthz', '/healthz'],
      ['nova', `/v1/runtime-deployments/${NOVA.manifestSha256}`],
      ['antiga', `/v1/runtime-deployments/${ANTIGA.manifestSha256}`],
      ['escola', `/v1/runtime-deployments/${ESCOLA.manifestSha256}`],
    ] as const) {
      const inicio = performance.now()
      const r = await fetch(`${WORKER}${caminho}`)
      const corpo = await r.text()
      worker[nome] = {
        status: r.status,
        release: /"releaseId":"([^"]+)"/.exec(corpo)?.[1] ?? null,
        ms: ms(inicio),
      }
    }
    for (const [nome, release] of [
      ['nova', NOVA],
      ['antiga-24-12', ANTIGA],
      ['salva-25-10', null],
      ['escola', ESCOLA],
    ] as const) {
      const sujeito = sujeitoTurtle(release)
      const inicio = performance.now()
      const r = await borda(
        contas,
        'POST',
        '/members/studio/free-runtime',
        {
          operation: 'execute',
          subject: sujeito,
          revision: createHash('sha256').update(JSON.stringify(sujeito)).digest('hex'),
          context: { kind: 'free', audience: 'kids', projectId: sujeito.id },
        },
        admin,
      )
      const decisao = r.dados
      const frame = objeto(decisao?.frame) ? String(decisao.frame.url) : null
      const frameStatus = frame ? (await fetch(frame)).status : null
      execucao[nome] = {
        status: r.status,
        ms: ms(inicio),
        release: objeto(decisao?.runtime) ? decisao.runtime.releaseId : null,
        releaseStatus: decisao?.releaseStatus ?? null,
        frameOrigem: frame ? new URL(frame).origin : null,
        frameCaminho: frame ? new URL(frame).pathname : null,
        frameStatus,
      }
    }
    for (const nome of ['nova', 'antiga', 'escola'])
      expect((worker[nome] as Json).status, `Worker ${nome}`).toBe(200)
    for (const [nome, release] of [
      ['nova', NOVA.releaseId],
      ['antiga-24-12', ANTIGA.releaseId],
      ['escola', ESCOLA.releaseId],
    ] as const) {
      const e = execucao[nome] as Json
      expect(e.status, `execução ${nome}`).toBe(200)
      expect(e.release, `release ${nome}`).toBe(release)
      expect(e.frameStatus, `frame.html ${nome}`).toBe(200)
    }
    expect((execucao['salva-25-10'] as Json).frameStatus).toBe(200)
  })
})

test('1. a criança comum não vê o Python nem a extensão Multiplayer que não conquistou', async ({
  browser,
}) => {
  test.setTimeout(5 * 60_000)
  const { contas } = await entrar()
  const evidencia: Json = {}
  await caso('1-negativo-crianca-comum', evidencia, async () => {
    const convidada = await convidadaNoKids(browser)
    const equipe = await equipeNoKids(browser)
    try {
      evidencia.galeria = await abrirEstudio(convidada.page, contas.kids)
      const opcoes = await bff(convidada.page, '/api/studio/free-options')
      const opcoesDaEquipe = await bff(equipe.page, '/api/studio/free-options')
      evidencia.freeOptions = {
        convidada: {
          status: opcoes.status,
          canCreatePython: opcoes.dados?.canCreatePython ?? null,
          teamPreview: opcoes.dados?.teamPreview ?? null,
        },
        equipe: {
          status: opcoesDaEquipe.status,
          canCreatePython: opcoesDaEquipe.dados?.canCreatePython ?? null,
          teamPreview: opcoesDaEquipe.dados?.teamPreview ?? null,
          politicas: politicas(opcoesDaEquipe.dados as Json | null),
        },
      }
      expect(opcoes.status).toBe(200)
      expect(opcoes.dados?.canCreatePython).not.toBe(true)
      expect(opcoes.dados?.teamPreview).not.toBe(true)
      expect(opcoesDaEquipe.dados?.teamPreview).toBe(true)
      expect(opcoesDaEquipe.dados?.canCreatePython).toBe(true)
      const ativa = politicas(opcoesDaEquipe.dados as Json | null).filter(
        (p) => p.status === 'active',
      )
      evidencia.ativa = ativa
      expect(ativa.map((p) => p.manifest)).toEqual([ESCOLA.manifestSha256])

      // O "Novo projeto" da convidada: sem Python.
      await convidada.page.getByRole('button', { name: 'Novo projeto' }).click()
      const janela = convidada.page.getByRole('dialog')
      await expect(janela).toBeVisible()
      evidencia.novoProjeto = (await controles(convidada.page, '[role="dialog"]')).map(limpar)
      await foto(convidada.page, '1-convidada-novo-projeto')
      await expect(janela.getByRole('radio', { name: /^Python/ })).toHaveCount(0)
      await expect(janela.getByText(/Python/)).toHaveCount(0)

      // Um projeto dela (o mesmo a cada run): "Mais blocos" sem o Multiplayer.
      const nome = 'Aceite sem Multiplayer'
      const abrir = convidada.page.getByRole('button', { name: `Abrir: ${nome}` })
      await janela.getByRole('button', { name: 'Agora não' }).click()
      if (await abrir.isVisible().catch(() => false)) await abrir.click()
      else {
        await convidada.page.getByRole('button', { name: 'Novo projeto' }).click()
        await janela.locator('input[name="new-project-name"]').fill(nome)
        await janela.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
      }
      await expect(editorAberto(convidada.page)).toBeVisible({ timeout: 120_000 })
      // "+ Mais blocos" da caixa de blocos; sem ela, o do painel "Mais opções".
      let maisBlocos = convidada.page.locator('button.sz-more-blocks').first()
      if (
        !(await maisBlocos
          .waitFor({ state: 'visible', timeout: 20_000 })
          .then(() => true)
          .catch(() => false))
      ) {
        await convidada.page.getByRole('button', { name: 'Mais opções', exact: true }).click()
        maisBlocos = convidada.page
          .getByRole('complementary', { name: 'Mais opções' })
          .getByRole('button', { name: 'Mais blocos', exact: true })
        await maisBlocos.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined)
      }
      if (await maisBlocos.isVisible().catch(() => false)) {
        await maisBlocos.click()
        const extensoes = convidada.page.getByRole('dialog')
        await expect(extensoes).toBeVisible({ timeout: 30_000 })
        evidencia.extensoes = (await controles(convidada.page, '[role="dialog"]')).map(limpar)
        await foto(convidada.page, '1-convidada-mais-blocos')
        await expect(extensoes.getByText('Multiplayer', { exact: true })).toHaveCount(0)
        await expect(extensoes.getByRole('button', { name: /Multiplayer/ })).toHaveCount(0)
      } else evidencia.extensoes = 'sem "Mais blocos" no painel da convidada'
      await expect(convidada.page.getByRole('tab', { name: 'Quatro jogadores' })).toHaveCount(0)
      await expect(convidada.page.getByRole('tab', { name: 'Jogar junto' })).toHaveCount(0)
    } catch (erro) {
      await evidenciar(convidada, 'falha-1-negativo')
      throw erro
    } finally {
      await convidada.contexto.close()
      await equipe.contexto.close()
    }
  })
})

const MOTORES = [
  {
    nome: 'Turtle',
    extensao: 'Turtle',
    marcador: 'aceite-turtle-ok',
    cores: [{ rgb: VERMELHO, minimo: 30 }],
    fonte: `import turtle
tela = turtle.Screen()
tela.setup(640, 480)
tela.bgcolor("white")
turtle.hideturtle()
turtle.pensize(12)
turtle.pencolor("#dc2626")
turtle.forward(150)
print("aceite-turtle-ok")
turtle.done()
`,
  },
  {
    nome: 'Pygame Zero',
    extensao: 'Pygame Zero',
    marcador: 'aceite-pgzero-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `import pgzrun
WIDTH = 320
HEIGHT = 240
print("aceite-pgzero-ok")


def draw():
    screen.fill((220, 38, 38))


pgzrun.go()
`,
  },
  {
    nome: 'Pygame-ce',
    extensao: 'Pygame-ce',
    marcador: 'aceite-pygame-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `import sys
import pygame

pygame.init()
tela = pygame.display.set_mode((320, 240))
print("aceite-pygame-ok", flush=True)
relogio = pygame.time.Clock()
while True:
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            pygame.quit()
            sys.exit()
    tela.fill((220, 38, 38))
    pygame.display.flip()
    relogio.tick(30)
`,
  },
  {
    nome: 'Raylib 2D',
    extensao: 'Raylib 2D',
    marcador: 'aceite-raylib2d-ok',
    cores: [{ rgb: VERMELHO, minimo: 500 }],
    fonte: `from pyray import *

init_window(320, 240, "Aceite 2D")
set_target_fps(30)
print("aceite-raylib2d-ok", flush=True)
while not window_should_close():
    begin_drawing()
    clear_background(Color(220, 38, 38, 255))
    end_drawing()
close_window()
`,
  },
  {
    nome: 'Raylib 3D',
    extensao: 'Raylib 3D',
    marcador: 'aceite-raylib3d-ok',
    cores: [
      { rgb: VERMELHO, minimo: 500 },
      { rgb: AZUL, minimo: 50 },
    ],
    fonte: `from pyray import *

init_window(320, 240, "Aceite 3D")
set_target_fps(30)
camera = Camera3D(Vector3(4, 4, 4), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)
print("aceite-raylib3d-ok", flush=True)
while not window_should_close():
    begin_drawing()
    clear_background(Color(220, 38, 38, 255))
    begin_mode_3d(camera)
    draw_cube(Vector3(0, 0, 0), 2, 2, 2, Color(17, 34, 170, 255))
    end_mode_3d()
    end_drawing()
close_window()
`,
  },
] as const

test('2. Python no editor: "Novo projeto" > Python e os cinco motores abrem e rodam', async ({
  browser,
}) => {
  test.setTimeout(25 * 60_000)
  const { contas } = await entrar()
  const motores: Json = {}
  await caso('2-python-no-editor', { motores }, async () => {
    const equipe = await equipeNoKids(browser)
    try {
      for (const motor of MOTORES) {
        const registro: Json = {}
        motores[motor.nome] = registro
        try {
          const criado = await criarProjetoPython(equipe, contas.kids, {
            nome: `Aceite ${motor.nome} ${RODADA}`,
            jeito: 'blocos',
          })
          registro.jeito = criado.jeito
          registro.galeria = criado.galeria
          registro.pythonPronto = criado.pythonPronto
          registro.criarAteEditor = criado.criarAteEditor
          if (criado.jeito === 'blocos') await irParaPonte(equipe)
          registro.instalar = await instalar(equipe, motor.extensao)
          await fecharExtensoes(equipe.page)
          registro.colagem = await escreverCodigo(equipe, motor.fonte)
          Object.assign(registro, await rodarEConferir(equipe, motor.marcador, [...motor.cores]))
          await foto(equipe.page, `2-${slug(motor.nome)}-rodando`)
          registro.estado = 'passou'
        } catch (erro) {
          registro.estado = 'falhou'
          registro.erro = limpar(String(erro)).slice(0, 1_000)
        }
      }
    } finally {
      await equipe.contexto.close()
    }
    const falhas = Object.entries(motores).filter(([, r]) => (r as Json).estado !== 'passou')
    if (falhas.length)
      throw new Error(`Motores que não abriram e rodaram: ${falhas.map(([n]) => n).join(', ')}`)
  })
})

for (const [indice, motor, minutos] of [
  ['3', { chave: 'main.py', nome: 'Turtle' }, SALA_PYTHON_MINUTOS],
  ['4', { chave: 'raylib2d', nome: 'Raylib 2D', extensao: 'Raylib 2D' }, SALA_PYTHON_MINUTOS],
  ['5', { chave: 'raylib3d', nome: 'Raylib 3D', extensao: 'Raylib 3D' }, 2],
] as const)
  test(`${indice}. ${motor.nome} com o Multiplayer: as quatro telas, a sala pela tela e a sala de duas pessoas`, async ({
    browser,
  }) => {
    test.setTimeout(14 * 60_000)
    const base = `${indice}-${slug(motor.nome)}`
    let evidencia: Json
    try {
      evidencia = await salaPython(browser, motor, minutos)
    } catch (erro) {
      // O projeto nem chegou à aba "Quatro jogadores": as três partes falham pelo mesmo motivo.
      const antes = (erro as { evidencia?: Json }).evidencia ?? {}
      const motivo = limpar(String(erro)).slice(0, 2_000)
      for (const parte of ['quatro-telas', 'sala-pela-tela', 'sala-duas-pessoas-pela-borda'])
        resultado(`${base}-${parte}`, 'falhou', { ...antes, erro: motivo })
      throw erro
    }
    const partes = (evidencia.partes ?? {}) as Record<string, { estado: Estado; erro?: string }>
    const comum = { motor: motor.nome, tempos: evidencia.tempos, colagem: evidencia.colagem }
    for (const [chave, parte] of [
      ['quatroTelas', 'quatro-telas'],
      ['salaPelaTela', 'sala-pela-tela'],
      ['salaPelaBorda', 'sala-duas-pessoas-pela-borda'],
    ] as const) {
      const p = partes[chave] ?? { estado: 'falhou' as const, erro: 'não rodou' }
      resultado(`${base}-${parte}`, p.estado, {
        ...comum,
        medida: evidencia[chave] ?? null,
        ...(chave === 'salaPelaTela'
          ? {
              pedido: evidencia.pedido ?? null,
              responsavel: evidencia.responsavel ?? null,
              partida: evidencia.partida ?? null,
              abertaUtc: evidencia.abertaUtc ?? null,
              fechadaUtc: evidencia.fechadaUtc ?? null,
              bloqueios: evidencia.bloqueios ?? null,
            }
          : {}),
        ...(p.erro ? { erro: p.erro } : {}),
      })
    }
    const falhas = Object.entries(partes).filter(([, p]) => p.estado !== 'passou')
    expect(falhas.map(([n, p]) => `${n}: ${p.erro ?? ''}`)).toEqual([])
  })

/** Traz um projeto do laboratório pela galeria ("Trazer um arquivo") e abre no editor. */
async function trazerEAbrir(pessoa: Pessoa, kids: string, projeto: Json, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `trazer ${nome}`, async () => {
    await abrirEstudio(page, kids)
    const inicio = performance.now()
    await page.locator('input[name="project-import-file"]').setInputFiles({
      name: `${slug(nome)}.szproject.json`,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...projeto, name: nome })),
    })
    // A galeria pode abrir o editor direto, perguntar na janela "O jogo chegou!" ou só guardar.
    const abrirNaJanela = page.getByRole('dialog').getByRole('button', { name: /^Abrir/ })
    const depois = page.getByRole('button', { name: 'Ver depois' })
    const naGaleria = page.getByRole('button', { name: `Abrir: ${nome}` }).first()
    const caminho: string[] = []
    let trazerAteResposta: number | null = null
    while (performance.now() - inicio < 150_000) {
      if (
        await editorAberto(page)
          .isVisible()
          .catch(() => false)
      )
        break
      if (await abrirNaJanela.isVisible().catch(() => false)) {
        trazerAteResposta ??= ms(inicio)
        caminho.push('janela: Abrir')
        await abrirNaJanela.first().click()
      } else if (await depois.isVisible().catch(() => false)) {
        trazerAteResposta ??= ms(inicio)
        caminho.push('janela: Ver depois')
        await depois.click()
      } else if (caminho.length && (await naGaleria.isVisible().catch(() => false))) {
        caminho.push('galeria: Abrir')
        await naGaleria.click()
      } else if (!caminho.length && performance.now() - inicio > 20_000) {
        if (await naGaleria.isVisible().catch(() => false)) {
          caminho.push('galeria: Abrir')
          await naGaleria.click()
        }
      }
      await page.waitForTimeout(1_000)
    }
    await expect(editorAberto(page)).toBeVisible({ timeout: 60_000 })
    await foto(page, `6-${slug(nome)}-aberto`)
    return {
      trazerAteResposta,
      trazerAteEditor: ms(inicio),
      caminho,
      rota: new URL(page.url()).pathname.replace(/[0-9A-Z]{26}/g, ':id'),
    }
  })
}

/** "Abrir as quatro telas": as quatro vagas jogam no editor (sala local do laboratório). */
async function quatroTelas(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `quatro telas ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const inicio = performance.now()
    await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
    const janela = page.getByRole('dialog', { name: 'Testar com quatro jogadores' })
    await expect(janela).toBeVisible({ timeout: 30_000 })
    const fase = janela.locator('[role="status"][data-phase]')
    await expect(fase).toHaveAttribute('data-phase', /playing|failed/, { timeout: 240_000 })
    if ((await fase.getAttribute('data-phase')) !== 'playing')
      throw new Error(`O laboratório parou: ${limpar((await janela.textContent()) ?? '')}`)
    const ateJogando = ms(inicio)
    await expect(janela.locator('iframe[data-player]')).toHaveCount(4)
    for (const vaga of [1, 2, 3, 4])
      await expect(
        page.frameLocator(`iframe[data-player="${vaga}"]`).locator('body'),
      ).toHaveAttribute('data-partida', 'pronta', { timeout: 90_000 })
    const ateQuatroProntas = ms(inicio)
    // O teclado da tela do Jogador 1 move o personagem dele (o kernel confirma a pose).
    const quadro = await (
      await page.locator('iframe[data-player="1"]').elementHandle()
    )?.contentFrame()
    let andou: number | string = 'sem leitura'
    if (quadro) {
      const x = () =>
        quadro.evaluate(() =>
          Number(
            (
              window as unknown as { SZWorld3D?: { playerPos(e: string): number } }
            ).SZWorld3D?.playerPos('x'),
          ),
        )
      const antes = await x().catch(() => Number.NaN)
      if (Number.isFinite(antes)) {
        await page.locator('iframe[data-player="1"]').click()
        await page.keyboard.down('ArrowRight')
        await expect.poll(x, { timeout: 20_000 }).toBeGreaterThan(antes)
        await page.keyboard.up('ArrowRight')
        andou = Number(((await x()) - antes).toFixed(2))
      }
    }
    await foto(page, `6-${slug(nome)}-quatro-telas`)
    await janela.getByRole('button', { name: 'Encerrar' }).click()
    await expect(page.locator('iframe[data-player]')).toHaveCount(0, { timeout: 30_000 })
    return { ateJogando, ateQuatroProntas, andou }
  })
}

/** A sala online do projeto aberto pela aba "Quatro jogadores", só a equipe, e o encerramento. */
async function salaOnlineSoAEquipe(pessoa: Pessoa, nome: string) {
  const { page } = pessoa
  return passo(pessoa, `sala online ${nome}`, async () => {
    await abrirQuatroJogadores(pessoa)
    const painel = salaDaEquipe(page)
    await expect(painel).toBeVisible({ timeout: 30_000 })
    const abertaUtc = new Date().toISOString()
    const inicio = performance.now()
    let preparando = false
    const vigia = setInterval(() => {
      void estadoDaSala(page)
        .textContent({ timeout: 500 })
        .then((t) => {
          if (t?.includes('Preparando o mundo')) preparando = true
        })
        .catch(() => undefined)
    }, 500)
    let tentativas: string[] = []
    try {
      tentativas = await abrirSalaDaEquipe(page)
    } finally {
      clearInterval(vigia)
    }
    const ateSala = ms(inicio)
    const codigo = (await painel.locator('[data-online-code]').textContent())?.trim() ?? ''
    if (codigo) {
      mascarar(codigo)
      codigosDaRodada.push(codigo)
    }
    await foto(page, `6-${slug(nome)}-sala-aberta`)
    // A partida com uma pessoa só: medida (a regra da sala pode pedir mais gente; não reprova).
    let partida: Json = {}
    try {
      await painel.getByRole('button', { name: 'Estou pronto' }).click()
      await expect(estadoDaSala(page)).toContainText('Prontos: 1', { timeout: 30_000 })
      const inicioDaPartida = performance.now()
      await painel.getByRole('button', { name: 'Começar a partida' }).click()
      await esperarFase(page, 'playing', 180_000)
      await expect(painel.locator('iframe[data-online-screen]')).toHaveCount(1, {
        timeout: 120_000,
      })
      partida = { ateJogando: ms(inicioDaPartida) }
      await page.waitForTimeout(15_000)
      await foto(page, `6-${slug(nome)}-sala-jogando`)
    } catch (erro) {
      partida = {
        semPartida: limpar(String(erro)).slice(0, 400),
        frase: limpar(
          (await estadoDaSala(page)
            .textContent()
            .catch(() => '')) ?? '',
        ),
      }
    }
    await painel.getByRole('button', { name: 'Encerrar a sala' }).click()
    await esperarFase(page, 'closed', 60_000)
    return {
      abertaUtc,
      fechadaUtc: new Date().toISOString(),
      preparando,
      tentativas,
      ateSala,
      partida,
    }
  })
}

/**
 * A sala de um projeto guardado pelo BFF do Kids (`POST /api/multiplayer/salas`, o pedido do painel),
 * repetindo a MESMA criação enquanto o servidor prepara o mapa do Mundo 3D (202); a equipe toma o
 * lugar (`/entrada`), lê o jogo da sala (`GET /jogo`) e o jogo do Pro (`POST /jogo-pro`), joga 60 s
 * e encerra.
 */
async function salaPeloBff(page: Page, projectId: string) {
  return page.evaluate(async (id) => {
    const sessao = document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
    const cabecalhos = {
      accept: 'application/json',
      'content-type': 'application/json',
      ...(sessao ? { 'x-sz-session': sessao } : {}),
    }
    const pedir = async (
      caminho: string,
      metodo: string,
      corpo?: unknown,
      chave = `aceite-${crypto.randomUUID()}`,
    ) => {
      const inicio = performance.now()
      const r = await fetch(caminho, {
        method: metodo,
        headers: { ...cabecalhos, 'idempotency-key': chave },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        cache: 'no-store',
      })
      const texto = await r.text()
      let dados: Record<string, unknown> | null = null
      try {
        dados = JSON.parse(texto)
      } catch {}
      return {
        status: r.status,
        ms: Math.round(performance.now() - inicio),
        dados,
        bytes: texto.length,
      }
    }
    const codigo = (d: Record<string, unknown> | null) =>
      ((d?.error as Record<string, unknown> | undefined)?.code as string | undefined) ?? null
    const abertaUtc = new Date().toISOString()
    const chave = `aceite-${crypto.randomUUID()}`
    const preparando: unknown[] = []
    const inicio = performance.now()
    const origem = { origin: { kind: 'saved-project', projectId: id } }
    let criada = await pedir('/api/multiplayer/salas', 'POST', origem, chave)
    while (criada.status === 202 && performance.now() - inicio < 300_000) {
      const espera = Number(
        (criada.dados?.preparing as Record<string, unknown> | undefined)?.retryAfterMs ?? 2000,
      )
      preparando.push({ ms: criada.ms, retryAfterMs: espera })
      await new Promise((ok) => setTimeout(ok, Math.min(Math.max(espera, 500), 15_000)))
      criada = await pedir('/api/multiplayer/salas', 'POST', origem, chave)
    }
    const room = (criada.dados?.room ?? null) as Record<string, unknown> | null
    const saida: Record<string, unknown> = {
      abertaUtc,
      criar: {
        status: criada.status,
        ateResposta: Math.round(performance.now() - inicio),
        preparando,
        codigo: codigo(criada.dados),
      },
    }
    if (!room?.roomId) return saida
    const sala = String(room.roomId)
    const geracao = Number(room.generation)
    const entrada = await pedir(`/api/multiplayer/salas/${sala}/entrada`, 'POST', {
      generation: geracao,
    })
    saida.entrada = { status: entrada.status, ms: entrada.ms, codigo: codigo(entrada.dados) }
    for (const [rota, metodo] of [
      ['jogo', 'GET'],
      ['jogo-pro', 'POST'],
    ] as const) {
      const r = await pedir(
        `/api/multiplayer/salas/${sala}/${rota}`,
        metodo,
        metodo === 'POST' ? { generation: geracao } : undefined,
      )
      saida[rota] = { status: r.status, ms: r.ms, codigo: codigo(r.dados), bytes: r.bytes }
    }
    await new Promise((ok) => setTimeout(ok, 60_000))
    const fim = await pedir(`/api/multiplayer/salas/${sala}/fim`, 'POST', { generation: geracao })
    saida.fim = { status: fim.status }
    saida.fechadaUtc = new Date().toISOString()
    return saida
  }, projectId)
}

test('6. laboratório "Quatro jogadores": o Mundo 3D, o Mundo 3D do Pro, o cenário do Molda e a água', async ({
  browser,
}) => {
  test.setTimeout(25 * 60_000)
  const { contas } = await entrar()
  const equipe = await equipeNoKids(browser)
  const gerar = (fixture: string, argumento: string) =>
    JSON.parse(
      execFileSync(
        'bun',
        ['--no-env-file', `packages/studio/e2e/fixtures/${fixture}/project.ts`, argumento],
        { cwd: RAIZ_DO_REPO, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
      ),
    ) as Json
  const falhas: string[] = []
  const trazidos: string[] = []
  try {
    for (const [item, fixture, argumento, nome] of [
      [
        '6a-mundo3d-quatro-telas-e-sala',
        'multiplayer-editor-lab-world-3d',
        'cooperative',
        'Aceite MP-38 Mundo 3D',
      ],
      [
        '6b-mundo3d-pro-quatro-telas-e-sala',
        'multiplayer-editor-lab-pro',
        'mundo',
        'Aceite MP-44 Mundo 3D Pro',
      ],
    ] as const) {
      const evidencia: Json = {}
      await caso(item, evidencia, async () => {
        evidencia.trazer = await trazerEAbrir(
          equipe,
          contas.kids,
          gerar(fixture, argumento),
          `${nome} ${RODADA}`,
        )
        trazidos.push(`${nome} ${RODADA}`)
        evidencia.quatroTelas = await quatroTelas(equipe, nome)
        evidencia.salaOnline = await salaOnlineSoAEquipe(equipe, nome)
      }).catch(() => falhas.push(item))
    }

    // As salas dos dois projetos pelo BFF do Kids (o mesmo pedido do painel), como no aceite de
    // 29/12: a sala com o mapa do servidor, o lugar da equipe, o jogo da sala e, no Pro, o jogo
    // compilado no studio-runtime.
    const pelaBorda: Json = {}
    await caso('6e-salas-mundo3d-e-pro-pelo-bff', pelaBorda, async () => {
      // A sala que a tela abriu e não conseguiu conectar ainda é da equipe: encerra antes.
      pelaBorda.encerrarAntes = await encerrarUltimaSala(equipe.page).catch((e) =>
        limpar(String(e)).slice(0, 200),
      )
      await equipe.page.waitForTimeout(5_000)
      await abrirEstudio(equipe.page, contas.kids)
      for (const nome of trazidos) {
        const id = await idGuardado(equipe.page, nome)
        if (!id) throw new Error(`O projeto trazido "${nome}" não está na galeria.`)
        mascarar(id)
        const sala = await salaPeloBff(equipe.page, id)
        pelaBorda[nome.includes('Pro') ? 'mundo3dPro' : 'mundo3d'] = sala
      }
      const m = pelaBorda.mundo3d as Json | undefined
      const p = pelaBorda.mundo3dPro as Json | undefined
      const criar = (x: Json | undefined) => (objeto(x?.criar) ? x.criar.status : null)
      const rota = (x: Json | undefined, r: string) =>
        objeto(x?.[r]) ? (x[r] as Json).status : null
      expect(criar(m), 'Mundo 3D: criar a sala').toBe(201)
      expect(rota(m, 'jogo'), 'Mundo 3D: o jogo da sala').toBe(200)
      expect(criar(p), 'Mundo 3D do Pro: criar a sala').toBe(201)
      expect(rota(p, 'jogo-pro'), 'Mundo 3D do Pro: o jogo compilado').toBe(200)
    }).catch(() => falhas.push('6e-salas-mundo3d-e-pro-pelo-bff'))

    // O cenário do Molda: o que a conta da equipe tem guardado no Molda Cenários.
    const molda: Json = {}
    await caso('6c-cenario-do-molda-e-agua', molda, async () => {
      await abrirEstudio(equipe.page, contas.kids)
      const lerLista = async (caminho: string) => {
        const r = await bff(equipe.page, caminho)
        const corpo = r.dados
        const listas = objeto(corpo)
          ? Object.entries(corpo).filter(([, v]) => Array.isArray(v))
          : Array.isArray(corpo)
            ? [['itens', corpo]]
            : []
        const itens = listas.flatMap(([, v]) => v as Json[]).filter(objeto)
        return {
          status: r.status,
          chaves: objeto(corpo) ? Object.keys(corpo) : null,
          ids: itens.map((i) => String(i.id ?? '')).filter(Boolean),
        }
      }
      const acessoAoMolda = await bff(equipe.page, '/api/cenarios/acesso')
      molda.acesso = {
        status: acessoAoMolda.status,
        dados: objeto(acessoAoMolda.dados)
          ? limpar(JSON.stringify(acessoAoMolda.dados)).slice(0, 400)
          : null,
      }
      const espacos = await lerLista('/api/cenarios/espacos')
      molda.espacos = {
        status: espacos.status,
        chaves: espacos.chaves,
        quantos: espacos.ids.length,
      }
      let mundos = 0
      let cenarios = 0
      for (const espaco of espacos.ids) {
        const m = await lerLista(`/api/cenarios/espacos/${espaco}/mundos`)
        mundos += m.ids.length
        for (const mundo of m.ids)
          cenarios += (await lerLista(`/api/cenarios/mundos/${mundo}/cenarios`)).ids.length
      }
      molda.mundos = mundos
      molda.cenarios = cenarios
      // A oficina dos cenários pela tela, para saber se a conta cria um cenário ali.
      const inicio = performance.now()
      await equipe.page.goto(`${contas.kids}/molda/cenarios`)
      await equipe.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
      molda.oficina = {
        ms: ms(inicio),
        caminho: new URL(equipe.page.url()).pathname,
        controles: (await controles(equipe.page)).map(limpar).slice(0, 60),
        tela: limpar((await equipe.page.locator('body').innerText()).replace(/\s+/g, ' ')).slice(
          0,
          800,
        ),
      }
      await foto(equipe.page, '6c-molda-cenarios')
      if (cenarios === 0)
        throw new Error(
          `A conta da equipe não tem cenário do Molda guardado (espaços ${espacos.ids.length}, mundos ${mundos}, cenários 0): o Mundo 3D com o cenário e a água do lago pedem um cenário trazido do Molda ("Trazer do Molda" > Cenários).`,
        )
      throw new Error(
        `A conta tem ${cenarios} cenário(s) do Molda; o Mundo 3D com o cenário ainda não foi montado por este aceite.`,
      )
    }).catch(() => falhas.push('6c-cenario-do-molda-e-agua'))

    // `/jogar/<id>/sala` do Mundo 3D do Pro: pede o jogo publicado no Mural.
    const mural: Json = {}
    await caso('6d-sala-do-jogo-publicado', mural, async () => {
      await equipe.page.goto(`${contas.kids}/mural-dos-criadores`)
      await equipe.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
      const jogos = [
        ...new Set(
          await equipe.page
            .locator('a[href*="/jogar/"]')
            .evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname)),
        ),
      ]
      mural.jogosNoMural = jogos.length
      mural.controles = (await controles(equipe.page)).map(limpar).slice(0, 40)
      await foto(equipe.page, '6d-mural')
      let comSala = 0
      for (const jogo of jogos.slice(0, 20)) {
        await equipe.page.goto(`${contas.kids}${jogo}`)
        const jogarJunto = equipe.page.getByRole('link', { name: 'Jogar junto' })
        if (await jogarJunto.isVisible({ timeout: 15_000 }).catch(() => false)) comSala++
      }
      mural.comJogarJunto = comSala
      if (comSala === 0)
        throw new Error(
          `Nenhum jogo do Mural alcançável pela equipe tem "Jogar junto" (${jogos.length} jogo(s) no Mural): a sala do jogo publicado pede um jogo com o Multiplayer publicado.`,
        )
    }).catch(() => falhas.push('6d-sala-do-jogo-publicado'))
  } finally {
    await equipe.contexto.close()
  }
  expect(falhas, 'itens do laboratório que falharam').toEqual([])
})

test('7. objetivos Python de uma aula publicada que a equipe alcança', async () => {
  test.setTimeout(12 * 60_000)
  const { contas, admin } = await entrar()
  const evidencia: Json = {}
  await caso('7-objetivos-python-de-aula', evidencia, async () => {
    const cursos: Json[] = []
    const listagens: Json = {}
    for (const publico of ['kids', 'adult'] as const) {
      let lidos = 0
      for (let offset = 0; offset < 1_000; offset += 100) {
        const r = await borda(
          contas,
          'GET',
          `/members/admin/courses?audience=${publico}&status=published&limit=100&offset=${offset}`,
          undefined,
          admin,
        )
        const itens = ((r.dados?.items as Json[] | undefined) ?? []) as Json[]
        listagens[`${publico}-${offset}`] = r.status
        for (const c of itens) cursos.push({ ...c, publico })
        lidos += itens.length
        if (itens.length < 100) break
      }
      evidencia[`cursos-${publico}`] = lidos
    }
    evidencia.listagens = listagens
    // Cada aula de cada curso publicado: o conteúdo traz os blocos do Estúdio e os objetivos.
    const aulas: { curso: string; publico: unknown; id: string }[] = []
    for (const curso of cursos) {
      const d = await borda(
        contas,
        'GET',
        `/members/admin/courses/${String(curso.id)}`,
        undefined,
        admin,
      )
      const vistos = new Set<string>()
      const andar = (v: unknown, dentroDeAulas: boolean) => {
        if (Array.isArray(v)) for (const x of v) andar(x, dentroDeAulas)
        else if (objeto(v)) {
          if (dentroDeAulas && typeof v.id === 'string' && !vistos.has(v.id)) {
            vistos.add(v.id)
            aulas.push({ curso: String(curso.slug ?? curso.id), publico: curso.publico, id: v.id })
          }
          for (const [k, x] of Object.entries(v)) andar(x, k === 'lessons')
        }
      }
      andar(d.dados, false)
    }
    evidencia.aulas = aulas.length
    const comPython: Json[] = []
    const naoLidas: Json[] = []
    let lidas = 0
    for (const aula of aulas) {
      const caminho = `/members/admin/lessons/${aula.id}/content`
      let r = await borda(contas, 'GET', caminho, undefined, admin)
      for (let tentativa = 0; r.status === 429 && tentativa < 4; tentativa++) {
        await new Promise((ok) => setTimeout(ok, 20_000))
        r = await borda(contas, 'GET', caminho, undefined, admin)
      }
      if (r.status !== 200) {
        naoLidas.push({ aula: aula.id, status: r.status })
        continue
      }
      lidas++
      const texto = JSON.stringify(r.dados ?? {})
      if (!/"programmingLanguage":"python"/.test(texto)) continue
      comPython.push({
        curso: aula.curso,
        publico: aula.publico,
        aula: aula.id,
        objetivos: /"(projectChecks|checks|objectives)":\[\{/.test(texto),
      })
    }
    evidencia.aulasLidas = lidas
    evidencia.aulasNaoLidas = naoLidas
    evidencia.aulasComPython = comPython
    if (naoLidas.length)
      throw new Error(
        `${naoLidas.length} aula(s) não puderam ser lidas; a lista não está completa.`,
      )
    const comObjetivo = comPython.filter((a) => a.objetivos)
    if (!comObjetivo.length)
      throw new Error(
        `Nenhuma aula publicada na staging tem objetivo Python (${cursos.length} cursos publicados, ${aulas.length} aulas lidas, ${comPython.length} com projeto Python e nenhum com objetivo).`,
      )
    throw new Error(
      `Há ${comObjetivo.length} aula(s) com objetivo Python; a conferência pela aula ainda não foi feita por este aceite.`,
    )
  })
})

/** O id que a galeria guardou (a cópia local da nuvem) para o projeto com este nome exato. */
async function idGuardado(page: Page, nome: string) {
  return page.evaluate(async (procurado) => {
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue
      const db = await new Promise<IDBDatabase>((ok, erro) => {
        const r = indexedDB.open(name)
        r.onsuccess = () => ok(r.result)
        r.onerror = () => erro(r.error)
      })
      for (const loja of Array.from(db.objectStoreNames)) {
        const todos = await new Promise<unknown[]>((ok) => {
          const r = db.transaction(loja, 'readonly').objectStore(loja).getAll()
          r.onsuccess = () => ok(r.result as unknown[])
          r.onerror = () => ok([])
        })
        for (const item of todos) {
          const texto = JSON.stringify(item) ?? ''
          if (!texto.includes(`"name":"${procurado}"`)) continue
          const achado = /"id":"([0-9A-Z]{26})"/.exec(texto)?.[1]
          if (achado) {
            db.close()
            return achado
          }
        }
      }
      db.close()
    }
    return null
  }, nome)
}

/**
 * A prova de sala da staging (`scripts/multiplayer/prova-staging-sala.ts`, MP-20/24) com as sessões
 * destas duas janelas: a equipe abre a sala do projeto guardado e convida, o responsável da
 * convidada deixa, a equipe aprova, as duas entram com o host oficial do navegador pela borda e
 * jogam (um `move` a cada 2 s, uma reação a cada 10 s) pelos minutos pedidos.
 */
async function provaDeSala(
  equipe: Pessoa,
  convidada: Pessoa,
  projetoId: string,
  minutos: number,
  arquivo: string,
  movimento: '2d' | '3d' = '2d',
) {
  const { contas, familia } = await entrar()
  const pasta = join(process.env.RUNNER_TEMP ?? tmpdir(), 'aceite-sessoes')
  const estadoEquipe = join(pasta, 'equipe.json')
  const estadoConvidada = join(pasta, 'convidada.json')
  await equipe.contexto.storageState({ path: estadoEquipe })
  await convidada.contexto.storageState({ path: estadoConvidada })
  const saida = join(RAIZ, arquivo)
  rmSync(saida, { force: true })
  let codigo: number | null
  try {
    codigo = await new Promise<number | null>((resolver) => {
      const filho = spawn(
        'bun',
        [
          '--no-env-file',
          'scripts/multiplayer/prova-staging-sala.ts',
          '--kids',
          contas.kids,
          '--borda',
          contas.gateway,
          '--anfitria',
          estadoEquipe,
          '--convidada',
          estadoConvidada,
          '--projeto',
          projetoId,
          '--minutos',
          String(minutos),
          '--saida',
          saida,
          '--movimento',
          movimento,
        ],
        {
          cwd: RAIZ_DO_REPO,
          env: { ...process.env, MP_PROVA_RESPONSAVEL_TOKEN: familia },
          stdio: ['ignore', 'inherit', 'inherit'],
        },
      )
      filho.on('exit', (code) => resolver(code))
    })
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
  const linhas = readFileSync(saida, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Json)
  const evento = (nome: string) => linhas.filter((l) => l.event === nome)
  const criada = evento('sala-criada')[0]
  const encerrada = evento('sala-encerrada')[0]
  const resumos = evento('resumo')
  const conectadas = evento('conectada')
  const entre = (de: unknown, ate: unknown) =>
    typeof de === 'string' && typeof ate === 'string' ? Date.parse(ate) - Date.parse(de) : null
  const medida = {
    minutos,
    saida: codigo,
    abertaUtc: criada?.t ?? null,
    fechadaUtc: encerrada?.t ?? null,
    salaAteEquipeConectada: entre(criada?.t, conectadas[0]?.t),
    salaAteConvidadaConectada: entre(criada?.t, conectadas[1]?.t),
    recusas: evento('recusa').concat(evento('erro')).slice(0, 5),
    resumos,
  }
  if (codigo !== 0)
    throw Object.assign(new Error(`A prova de sala saiu com ${codigo}.`), { medida })
  if (resumos.length !== 2) throw new Error(`A prova de sala trouxe ${resumos.length} resumo(s).`)
  for (const r of resumos) {
    if (!(Number(r.tickFinal) > 0 && Number(r.estadosConfirmados) > 100))
      throw new Error(`A partida não andou para ${String(r.who)}.`)
    // A pessoa precisa estar na sala no fim dos minutos (uma sessão fechada no meio, por protocolo
    // ou pela sala, não é partida jogada até o fim).
    if (r.statusFinal !== 'connected')
      throw Object.assign(
        new Error(`${String(r.who)} terminou fora da sala (${String(r.statusFinal)}).`),
        { medida },
      )
  }
  return medida
}

test('8. sala de duas pessoas do Jogo 2D (prova de sala da staging)', async ({ browser }) => {
  test.setTimeout(15 * 60_000)
  const { contas } = await entrar()
  const evidencia: Json = { minutos: SALA_MINUTOS }
  await caso('8-sala-jogo-2d-duas-pessoas', evidencia, async () => {
    const equipe = await equipeNoKids(browser)
    const convidada = await convidadaNoKids(browser)
    try {
      await abrirEstudio(equipe.page, contas.kids)
      const abrir = equipe.page.getByRole('button', { name: /^Abrir:? Coleta da família$/ }).first()
      await expect(abrir).toBeVisible({ timeout: 60_000 })
      const inicio = performance.now()
      await abrir.click()
      await expect(editorAberto(equipe.page)).toBeVisible({ timeout: 90_000 })
      evidencia.abrirProjetoGuardado = ms(inicio)
      evidencia.abaDoLaboratorio = await equipe.page
        .getByRole('tab', { name: 'Quatro jogadores' })
        .isVisible({ timeout: 30_000 })
        .catch(() => false)
      const projetoId =
        new URL(equipe.page.url()).searchParams.get('projeto') ??
        (await idGuardado(equipe.page, 'Coleta da família'))
      await foto(equipe.page, '8-coleta-aberta')
      if (!projetoId) throw new Error('O endereço do editor não traz o projeto aberto.')
      mascarar(projetoId)
      await abrirEstudio(equipe.page, contas.kids)
      Object.assign(
        evidencia,
        await provaDeSala(equipe, convidada, projetoId, SALA_MINUTOS, 'sala.jsonl'),
      )
    } finally {
      await equipe.contexto.close()
      await convidada.contexto.close()
    }
  })
})
