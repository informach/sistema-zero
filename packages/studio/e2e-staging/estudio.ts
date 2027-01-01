import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Frame, type Locator, type Page } from '@playwright/test'
import {
  bff,
  type Contas,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  novaPessoa,
  type Perfil,
  type Pessoa,
  RAIZ,
  registrar,
} from './staging'

/**
 * As peças do aceite do Multiplayer na staging pela tela (o `aceite-mp22.spec.ts` e o
 * `sala-pela-tela.spec.ts`): o registro dos resultados, as pessoas (a equipe e a convidada entrando
 * pelo código de acesso), a rede e as recusas vistas, as fotos sem segredo, o Estúdio do Kids (criar
 * o projeto Python, instalar, escrever, trazer um arquivo), a leitura das cores nos quadros e a sala
 * online da aba "Quatro jogadores".
 */

export const WORKER = 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
export const ATIVA = {
  releaseId: '2026-12-31-multiplayer-pgzero-1',
  manifestSha256: '3d9d41cc4794112f5a97b37e3efa940a61b984128d95489d4861e16ff9ed5c06',
}
/** A release anterior segue disponível para os projetos salvos. */
export const ESCOLA = {
  releaseId: '2026-12-29-multiplayer-escola-1',
  manifestSha256: '083c08fe76cc89875617b73c1e8f5945f25b8f29af8169454c01eb90cdba782a',
}
export const RAIZ_DO_REPO = fileURLToPath(new URL('../../..', import.meta.url))
/** Sufixo dos projetos criados neste run (o "Novo projeto" recusa nome repetido). */
// O GitHub conserva o ID ao repetir a execução. A galeria já pode ter os nomes anteriores.
const idDaRodada = (process.env.GITHUB_RUN_ID ?? String(Date.now())).slice(-6)
export const RODADA = `${idDaRodada}-${process.env.GITHUB_RUN_ATTEMPT ?? '1'}`

/** As cores de cada vaga nos programas do laboratório (`multiplayer-python-authoring/program.ts`). */
export const CORES_DAS_VAGAS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}

export type Json = Record<string, unknown>
export const objeto = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
export type Estado = 'passou' | 'falhou'

// ── Registro dos resultados (um arquivo por linha; o `resultado.json` junta todos).

const RESULTADOS = join(RAIZ, 'resultados.jsonl')
export function resultado(item: string, estado: Estado, evidencia: unknown) {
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
export async function caso(item: string, evidencia: Json, corpo: () => Promise<void>) {
  try {
    await corpo()
    resultado(item, 'passou', evidencia)
  } catch (erro) {
    resultado(item, 'falhou', { ...evidencia, erro: limpar(String(erro)).slice(0, 2_000) })
    throw erro
  }
}

// ── Sessões.

function contasDaEquipe() {
  const contas = lerContas()
  if (!contas.staff)
    throw new Error('Falta a conta staff de QA. Prepare o aceite com --multiplayer.')
  return { ...contas, staff: contas.staff }
}

let acesso: { contas: ReturnType<typeof contasDaEquipe>; familia: string; staff: string } | null =
  null
// A rodada dura mais que os 15 minutos da sessão na borda. Renovar antes de
// iniciar outro fluxo, inclusive a aprovação da família na prova de sala.
let renovarEm = 0
export async function entrar() {
  const agora = performance.now()
  if (acesso && agora < renovarEm) return acesso
  const contas = acesso?.contas ?? contasDaEquipe()
  if (!acesso) {
    for (const nome of [
      contas.staff.perfil.name,
      contas.adminPerfil.name,
      ...contas.criancas.map((c) => c.name),
    ])
      nomesDosPerfis.push(nome)
  }
  acesso = {
    contas,
    familia: await entrarNaBorda(contas, contas.familia, 'familia'),
    staff: await entrarNaBorda(contas, contas.staff, 'staff'),
  }
  renovarEm = agora + 8 * 60_000
  return acesso
}
export const nomesDosPerfis: string[] = []
/** As recusas de CSP e de CORS que o navegador escreveu no console (sem a consulta do endereço). */
export const bloqueiosVistos: { t: number; quem: string; texto: string }[] = []
export const codigosDaRodada: string[] = []

/** Tira da evidência o que identifica perfil, convite ou sala. */
export function limpar(texto: string) {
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
export async function codigoComNovaTentativa(
  contas: Contas,
  token: string,
  perfil: Perfil,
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
export async function equipeNoKids(browser: Browser, quem = 'equipe') {
  const { contas } = await entrar()
  const pessoa = await novaPessoa(browser, quem)
  await pessoa.contexto.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: contas.kids,
  })
  vigiarRede(pessoa)
  const entrarDeNovo = async () => {
    const { staff } = await entrar()
    await entrarNoKids(
      contas,
      pessoa,
      await codigoComNovaTentativa(contas, staff, contas.staff.perfil, quem),
    )
    const opcoes = await bff(pessoa.page, '/api/studio/free-options')
    if (opcoes.status !== 200 || opcoes.dados?.teamPreview !== true)
      throw new Error('O Members não confirmou a prévia do perfil próprio de staff em staging.')
  }
  relogar.set(pessoa.page, entrarDeNovo)
  try {
    await entrarDeNovo()
    return pessoa
  } catch (erro) {
    await pessoa.contexto.close()
    throw erro
  }
}

/** "Teste Convidada": a criança comum de outra família (faixa Inventor). */
export async function convidadaNoKids(browser: Browser) {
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
export function vigiarRede(pessoa: Pessoa) {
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
export async function foto(page: Page, nome: string) {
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

export async function evidenciar(pessoa: Pessoa, nome: string) {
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

export const slug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 60)

/** Um passo medido; se falhar, a tela vai para o registro antes do erro subir. */
export async function passo<T>(pessoa: Pessoa, nome: string, corpo: () => Promise<T>): Promise<T> {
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

export const ms = (inicio: number) => Math.round(performance.now() - inicio)

// ── O Estúdio pela tela.

/** Abre a galeria do Estúdio e mede até "Novo projeto" estar na tela. */
export async function abrirEstudio(page: Page, kids: string) {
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
/** A galeria Kids usa “Abrir Nome”. A anterior usa “Abrir: Nome”.
 * Não confundir uma cópia ou outro projeto cujo título começa igual. */
export function botaoDoProjeto(page: Page, nome: string) {
  return page
    .getByRole('button', { name: `Abrir ${nome}`, exact: true })
    .or(page.getByRole('button', { name: `Abrir: ${nome}`, exact: true }))
    .first()
}

export function janelaNovoProjeto(page: Page) {
  return page.getByRole('dialog').filter({ has: page.locator('input[name="new-project-name"]') })
}

export const relogar = new WeakMap<Page, () => Promise<void>>()
/** O nome do projeto aberto no editor desta página (para reabrir depois de recarregar). */
export const projetoAberto = new WeakMap<Page, string>()
export const ultimaSala = new WeakMap<Page, { roomId: string; generation: number }>()
/** O id do último projeto que a página subiu para a conta (pelo caminho da gravação). */
export const ultimoGravado = new WeakMap<Page, string>()

/** "Encerrar a sala" pelo BFF (o mesmo pedido do botão) para a última sala que a página criou. */
export async function encerrarUltimaSala(page: Page) {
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

export const editorAberto = (page: Page) => page.locator('.monaco-editor, .blocklySvg').first()

/**
 * "Novo projeto" > Python, pela janela real: a linguagem, o jeito (com blocos ou com código, se a
 * janela oferecer) e o ponto de partida. Devolve o jeito usado e os tempos.
 */
export async function criarProjetoPython(
  pessoa: Pessoa,
  kids: string,
  pedido: { nome: string; jeito: 'blocos' | 'codigo'; ponto?: RegExp },
) {
  const { page } = pessoa
  return passo(pessoa, `criar ${pedido.nome}`, async () => {
    const galeria = await abrirEstudio(page, kids)
    await page.getByRole('button', { name: 'Novo projeto' }).click()
    const janela = janelaNovoProjeto(page)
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
    const opcoes = (await controles(page, janela)).map(limpar)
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
export async function irParaPonte(pessoa: Pessoa) {
  const { page } = pessoa
  await passo(pessoa, 'Ponte', async () => {
    await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 60_000 })
    await page.getByRole('button', { name: 'Ponte', exact: true }).click()
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 60_000 })
  })
}

/** "Mais opções" > "Mais blocos": a janela das extensões Python. */
export async function abrirExtensoes(page: Page) {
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
export async function sondarWorker(kids: string) {
  const sha = ATIVA.manifestSha256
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
export async function blocosProntos(pessoa: Pessoa) {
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
      const naGaleria = nome ? botaoDoProjeto(page, nome) : null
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
export async function instalar(pessoa: Pessoa, nome: string) {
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

export async function fecharExtensoes(page: Page) {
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
export async function escreverCodigo(pessoa: Pessoa, fonte: string) {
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
export function quadros(page: Page) {
  return page.frames().filter((f) => f !== page.mainFrame())
}

/**
 * Conta os pixels de cada cor nos canvas de um quadro (WebGL copiado para um canvas 2D; o Raylib
 * preserva o quadro pintado) e o centro deles. Folga por canal só para a conversão de cor.
 */
export async function pixelsNoQuadro(quadro: Frame, cores: [number, number, number][], folga = 6) {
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
export async function ondeEstaACor(lista: Frame[], rgb: [number, number, number]) {
  let melhor: { quadro: Frame; n: number; x: number; y: number } | null = null
  for (const quadro of lista) {
    const [r] = await pixelsNoQuadro(quadro, [rgb], 3)
    if (r && r.n > 8 && (!melhor || r.n > melhor.n)) melhor = { quadro, ...r }
  }
  return melhor
}

/** O quadro de um iframe e todos os quadros dentro dele. */
export async function quadrosDe(iframe: Locator) {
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
export async function focarTela(tela: Locator) {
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
export async function abrirMensagens(page: Page) {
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
export async function rodarEConferir(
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

export async function rodarUmaVez(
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

export const salaDaEquipe = (page: Page) =>
  page.getByRole('region', { name: 'Sala online da equipe' })
export const estadoDaSala = (page: Page) => salaDaEquipe(page).locator('[data-online-status]')

export async function faseDaSala(page: Page) {
  return salaDaEquipe(page)
    .getAttribute('data-phase', { timeout: 2_000 })
    .catch(() => null)
}

/** Espera a fase da sala; se ela parar em "failed", a falha traz a frase e o detalhe da tela. */
export async function esperarFase(page: Page, fase: string, prazo: number) {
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
export async function abrirSalaDaEquipe(page: Page) {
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
export async function abrirQuatroJogadores(pessoa: Pessoa) {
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
export async function lugarDaCrianca(page: Page) {
  const rotulo = page
    .getByRole('complementary', { name: 'Partida' })
    .locator('section', { has: page.getByRole('heading', { name: 'Você', exact: true }) })
    .locator('strong')
  await expect(rotulo).toHaveText(/^Jogador \d$/, { timeout: 60_000 })
  return Number(((await rotulo.textContent()) ?? '').replace('Jogador ', ''))
}

/** Traz um projeto do laboratório pela galeria ("Trazer um arquivo") e abre no editor. */
export async function trazerEAbrir(pessoa: Pessoa, kids: string, projeto: Json, nome: string) {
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
    const naGaleria = botaoDoProjeto(page, nome)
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

/** O id que a galeria guardou (a cópia local da nuvem) para o projeto com este nome exato. */
export async function idGuardado(page: Page, nome: string) {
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
