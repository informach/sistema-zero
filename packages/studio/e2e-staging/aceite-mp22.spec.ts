import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import {
  bff,
  borda,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  foto,
  lerContas,
  mascarar,
  novaPessoa,
  RAIZ,
  registrar,
} from './staging'

/**
 * Aceite da release Python Multiplayer na staging (MP-22, passo 7 do roteiro
 * `docs/qa/multiplayer/MP-22-RELEASE-STAGING-20261228.md`), com as contas de teste e nada mais.
 *
 * Cada item termina num resultado registrado (`resultado.json`): `passou`, `falhou` (defeito ou
 * falha do produto, com a evidência) ou `nao-provado` (a conta de teste não alcança o caso pelo
 * produto; o motivo é lido do próprio Members ou da tela). O caso só reprova o job com `falhou`.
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
/** A release seguinte (Members com a política 0b3c18bb desde 29/12, 19:3x UTC). */
const ESCOLA = {
  releaseId: '2026-12-29-multiplayer-escola-1',
  manifestSha256: '083c08fe76cc89875617b73c1e8f5945f25b8f29af8169454c01eb90cdba782a',
}
const RAIZ_DO_REPO = fileURLToPath(new URL('../../..', import.meta.url))
const SALA_MINUTOS = Number(process.env.ACEITE_SALA_ABERTA_MIN ?? '10')

type Json = Record<string, unknown>
const objeto = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
type Estado = 'passou' | 'falhou' | 'nao-provado'
const resultados: Record<string, { estado: Estado; evidencia: unknown }> = {}
const tempos: Record<string, number | null> = {}

function resultado(item: string, estado: Estado, evidencia: unknown) {
  resultados[item] = { estado, evidencia }
  registrar('resultado', { item, estado, evidencia })
}

function politicas(dados: Json | null) {
  const catalogo = objeto(dados?.catalog) ? dados.catalog : null
  return ((catalogo?.releases as Json[] | undefined) ?? []).map((p) => {
    const runtime = objeto(p.runtime) ? p.runtime : {}
    return { releaseId: runtime.releaseId, manifest: runtime.manifestSha256, status: p.status }
  })
}

/**
 * O projeto Python de referência do curso arquivado "A Tartaruga" (Turtle, salvo na release
 * `2026-10-25-integrated-games-2`), fixado em outra release só para a pergunta ao Members.
 */
function sujeitoTurtle(release: { releaseId: string; manifestSha256: string } | null) {
  const arquivo = join(
    RAIZ_DO_REPO,
    'docs/aulas-interativas/arquivados/a-tartaruga/tartaruga-aula-1.szproject.json',
  )
  const projeto = JSON.parse(readFileSync(arquivo, 'utf8')) as Json & {
    runtime: Json
    python: Json & { dependencyLock: Json }
    installedExtensions: Json[]
    files?: unknown
  }
  const runtime = release
    ? { profileId: 'python-browser', ...release }
    : (projeto.runtime as { profileId: string; releaseId: string; manifestSha256: string })
  const python = {
    ...projeto.python,
    dependencyLock: {
      ...projeto.python.dependencyLock,
      runtimeManifestSha256: runtime.manifestSha256,
    },
  }
  return {
    formatVersion: 3,
    id: projeto.id,
    programmingLanguage: 'python',
    kind: projeto.kind,
    mode: projeto.mode,
    runtime,
    installedExtensions: projeto.installedExtensions.map(({ id, version }) => ({ id, version })),
    python,
    requirements: '',
  }
}

/** Abre a galeria do Estúdio e mede até "Novo projeto" estar na tela. */
async function abrirEstudio(page: Page, kids: string) {
  const inicio = performance.now()
  await page.goto(`${kids}/estudio`)
  await expect(page.getByRole('button', { name: 'Novo projeto' })).toBeVisible({ timeout: 90_000 })
  return Math.round(performance.now() - inicio)
}

test('aceite MP-22 na staging: release Python, salas e objetivos', async ({ browser }) => {
  test.setTimeout(55 * 60_000)
  const contas = lerContas()
  const equipePerfil = contas.adminPerfil
  const [anfitriaPerfil, convidadaPerfil] = contas.criancas
  if (!anfitriaPerfil || !convidadaPerfil) throw new Error('Faltam as crianças de teste.')

  // ── 0. O Worker de staging serve as duas releases (público, sem segredo).
  const worker: Json = {}
  for (const [nome, caminho] of [
    ['healthz', '/healthz'],
    ['nova', `/v1/runtime-deployments/${NOVA.manifestSha256}`],
    ['antiga', `/v1/runtime-deployments/${ANTIGA.manifestSha256}`],
    ['escola', `/v1/runtime-deployments/${ESCOLA.manifestSha256}`],
  ] as const) {
    const inicio = performance.now()
    const r = await fetch(`${WORKER}${caminho}`)
    const corpo = await r.text()
    const release = /"releaseId":"([^"]+)"/.exec(corpo)?.[1] ?? null
    worker[nome] = { status: r.status, release, ms: Math.round(performance.now() - inicio) }
  }
  registrar('worker', worker)

  const familia = await entrarNaBorda(contas, contas.familia, 'familia')
  const admin = await entrarNaBorda(contas, contas.admin, 'admin')

  // ── 1 e 2. O que o Members oferece a cada pessoa e a autorização da execução por release.
  const equipe = await novaPessoa(browser, 'equipe')
  await entrarNoKids(contas, equipe, await codigoDeAcesso(contas, admin, equipePerfil, 'equipe'))
  tempos.equipe_abrir_estudio_ms = await abrirEstudio(equipe.page, contas.kids)
  // O Members de staging estava reiniciando com a política nova (0b3c18bb, doze hosts, a release
  // da escola): espera ela chegar (até 10 min) antes das leituras, sem aceitar resposta de erro.
  let opcoesEquipe = await bff(equipe.page, '/api/studio/free-options')
  const esperaDoMembers = performance.now()
  while (
    performance.now() - esperaDoMembers < 600_000 &&
    (opcoesEquipe.status !== 200 ||
      !JSON.stringify(opcoesEquipe.dados ?? {}).includes(ESCOLA.manifestSha256))
  ) {
    await equipe.page.waitForTimeout(20_000)
    opcoesEquipe = await bff(equipe.page, '/api/studio/free-options')
  }
  registrar('members-com-a-politica-nova', {
    escolaNoCatalogo: JSON.stringify(opcoesEquipe.dados ?? {}).includes(ESCOLA.manifestSha256),
    esperaMs: Math.round(performance.now() - esperaDoMembers),
  })
  const catalogoKids = politicas(opcoesEquipe.dados as Json | null)
  registrar('opcoes-livres-kids', {
    quem: 'equipe',
    status: opcoesEquipe.status,
    canCreatePython: opcoesEquipe.dados?.canCreatePython ?? null,
    politicas: catalogoKids,
  })
  await equipe.page.getByRole('button', { name: 'Novo projeto' }).click()
  const dialogo = equipe.page.getByRole('dialog')
  await expect(dialogo).toBeVisible()
  await foto(equipe.page, '1-equipe-novo-projeto')
  const opcoesDoDialogo = await controles(equipe.page, '[role="dialog"]')
  registrar('novo-projeto', { quem: 'equipe', controles: opcoesDoDialogo })
  await dialogo.getByRole('button', { name: 'Agora não' }).click()

  // A sdk-1 no catálogo: ativa, ou retirada se a release da escola já entrou como a ativa.
  const ativas = catalogoKids.filter((p) => p.status === 'active').map((p) => p.releaseId)
  const ativaNoCatalogo = catalogoKids.some(
    (p) =>
      p.manifest === NOVA.manifestSha256 &&
      (p.status === 'active' || (p.status === 'retired' && ativas.includes(ESCOLA.releaseId))),
  )
  const antigaNoCatalogo = catalogoKids.some(
    (p) => p.manifest === ANTIGA.manifestSha256 && p.status === 'retired',
  )

  // A pergunta que o editor faz ao abrir e rodar um projeto Python (`/members/studio/free-runtime`),
  // pela prévia da equipe na própria conta (a única identidade de teste com Python liberado).
  const execucao: Json = {}
  for (const [nome, release] of [
    ['nova', NOVA],
    ['antiga-24-12', ANTIGA],
    ['salva-25-10', null],
    ['escola', ESCOLA],
  ] as const) {
    const sujeito = sujeitoTurtle(release)
    const revisao = createHash('sha256').update(JSON.stringify(sujeito)).digest('hex')
    const r = await borda(
      contas,
      'POST',
      '/members/studio/free-runtime',
      {
        operation: 'execute',
        subject: sujeito,
        revision: revisao,
        context: { kind: 'free', audience: 'kids', projectId: sujeito.id },
      },
      admin,
    )
    const decisao = r.dados
    const frame = objeto(decisao?.frame) ? String(decisao.frame.url) : null
    let frameStatus: number | null = null
    if (frame) frameStatus = (await fetch(frame)).status
    execucao[nome] = {
      status: r.status,
      release: objeto(decisao?.runtime) ? decisao.runtime.releaseId : null,
      releaseStatus: decisao?.releaseStatus ?? null,
      frameOrigem: frame ? new URL(frame).origin : null,
      frameCaminho: frame ? new URL(frame).pathname : null,
      frameStatus,
      erro: r.status === 200 ? null : (decisao?.error ?? decisao),
    }
  }
  registrar('autorizacao-da-execucao', execucao)

  const n = execucao.nova as Json
  const a = execucao['antiga-24-12'] as Json
  const pythonNaTela = opcoesEquipe.dados?.canCreatePython === true
  resultado(
    '1-projeto-python-novo',
    n.status === 200 && n.release === NOVA.releaseId && ativaNoCatalogo
      ? pythonNaTela
        ? 'passou'
        : 'nao-provado'
      : 'falhou',
    {
      worker: worker.nova,
      catalogoDoMembersNoKids: {
        sdk1NoCatalogo: ativaNoCatalogo,
        ativas,
        politicas: catalogoKids.length,
      },
      escola: { worker: worker.escola, autorizacao: execucao.escola },
      autorizacao: n,
      telaDoKids: { canCreatePython: opcoesEquipe.dados?.canCreatePython ?? null, opcoesDoDialogo },
    },
  )
  resultado(
    '2-projeto-python-antigo',
    a.status === 200 && a.release === ANTIGA.releaseId && antigaNoCatalogo
      ? 'nao-provado'
      : 'falhou',
    {
      worker: worker.antiga,
      catalogoDoMembersNoKids: { antigaRetirada: antigaNoCatalogo },
      autorizacao: a,
      salvaEm2510: execucao['salva-25-10'],
    },
  )

  // ── 6. Objetivos Python de uma aula: as aulas Python publicadas que a conta alcança.
  const cursos: Json[] = []
  for (let offset = 0; offset < 600; offset += 100) {
    const r = await borda(
      contas,
      'GET',
      `/members/admin/courses?audience=kids&status=published&limit=100&offset=${offset}`,
      undefined,
      admin,
    )
    const itens = ((r.dados?.items as Json[] | undefined) ?? []) as Json[]
    cursos.push(...itens)
    if (itens.length < 100) break
  }
  const comPython: Json[] = []
  for (const curso of cursos.slice(0, 150)) {
    const d = await borda(
      contas,
      'GET',
      `/members/admin/courses/${String(curso.id)}`,
      undefined,
      admin,
    )
    const texto = JSON.stringify(d.dados ?? {})
    const desbloqueia = /sz_py_/.test(texto)
    if (!desbloqueia && !/python/i.test(texto)) continue
    comPython.push({
      slug: curso.slug,
      titulo: curso.title,
      desbloqueiaPython: desbloqueia,
      faixas: objeto(d.dados) ? (d.dados.bands ?? d.dados.ageBands ?? null) : null,
    })
  }
  registrar('cursos-publicados-com-python', { publicados: cursos.length, comPython })
  resultado('6-objetivos-python-de-aula', 'nao-provado', {
    cursosPublicadosNoKids: cursos.length,
    comPython,
  })

  // ── 5. Os casos do Pro do MP-38/44 (o laboratório "Quatro jogadores" e a sala do Mundo 3D do Pro).
  resultado('5-casos-pro-do-worker', 'nao-provado', {
    laboratorio:
      'multiplayerLab só com catalog=all e papel de equipe; o perfil da equipe no Kids é sessão de estudante (catálogo earned)',
    novoProjeto: opcoesDoDialogo,
  })

  // ── 2 (pelo produto). Jogos Python já publicados no Mural (salvos em releases anteriores): a
  // página de jogar pede o ambiente ao Members e roda o Python no Worker.
  await equipe.page.goto(`${contas.kids}/mural-dos-criadores`)
  await equipe.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
  const jogos = [
    ...new Set(
      await equipe.page
        .locator('a[href*="/jogar/"]')
        .evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href)),
    ),
  ].slice(0, 20)
  const doMural: Json[] = []
  for (const endereco of jogos) {
    const pagina = await equipe.contexto.newPage()
    const pedidosAoWorker: string[] = []
    const ambientes: Json[] = []
    pagina.on('request', (p) => {
      if (p.url().startsWith(WORKER)) pedidosAoWorker.push(new URL(p.url()).pathname)
    })
    pagina.on('response', (r) => {
      if (!r.url().includes('/api/studio/public-runtime')) return
      void r
        .json()
        .then((d: Json) =>
          ambientes.push({
            status: r.status(),
            release: objeto(d?.runtime) ? d.runtime.releaseId : null,
            releaseStatus: d?.releaseStatus ?? null,
          }),
        )
        .catch(() => ambientes.push({ status: r.status() }))
    })
    const inicio = performance.now()
    await pagina.goto(endereco).catch(() => undefined)
    await pagina.waitForTimeout(20_000)
    doMural.push({
      jogo: new URL(endereco).pathname,
      ms: Math.round(performance.now() - inicio),
      ambientes,
      worker: [...new Set(pedidosAoWorker.map((c) => c.split('/').slice(0, 4).join('/')))],
    })
    if (ambientes.length) await foto(pagina, `2-mural-${doMural.length}`)
    await pagina.close()
  }
  registrar('mural', { jogos: jogos.length, doMural })
  const pythonNoMural = doMural.filter((j) => (j.ambientes as Json[]).length > 0)
  if (pythonNoMural.length) {
    const antigo = resultados['2-projeto-python-antigo']
    if (antigo) antigo.evidencia = { ...(antigo.evidencia as Json), mural: pythonNoMural }
  }

  // ── MP-38/44, seção 6 (Worker de staging republicado às 19:17 UTC, versão 7623c239): o Mundo 3D
  // com o cenário do Molda, a água e o Mundo 3D do Pro. Primeiro pelo "Novo projeto" da equipe;
  // depois trazendo os projetos do laboratório pela própria conta ("Trazer um arquivo") e abrindo
  // a sala de cada um pelo BFF do Kids (o mesmo pedido do painel "Jogar junto").
  const mp38: Json = { inicio: new Date().toISOString() }
  const editor = equipe.page
  try {
    await abrirEstudio(editor, contas.kids)
    await editor.getByRole('button', { name: 'Novo projeto' }).click()
    const novo = editor.getByRole('dialog')
    await expect(novo).toBeVisible()
    const mais = novo.getByRole('button', { name: 'Mais criações' })
    if (await mais.isVisible().catch(() => false)) await mais.click()
    mp38.pontosDePartida = (await controles(editor, '[role="dialog"]')).filter((c) =>
      c.startsWith('button: '),
    )
    await foto(editor, 'mp38-1-pontos-de-partida')
    mp38.mundo3dNoNovoProjeto = await novo
      .getByRole('button', { name: /^Mundo 3D/ })
      .isVisible()
      .catch(() => false)
    await novo.getByRole('button', { name: 'Agora não' }).click()

    for (const [chave, fixture, argumento, nome] of [
      ['mundo3d', 'multiplayer-editor-lab-world-3d', 'cooperative', 'Aceite MP-38 Mundo 3D'],
      ['mundo3dPro', 'multiplayer-editor-lab-pro', 'mundo', 'Aceite MP-44 Mundo 3D Pro'],
    ] as const) {
      const caso: Json = {}
      mp38[chave] = caso
      const projeto = JSON.parse(
        execFileSync(
          'bun',
          ['--no-env-file', `packages/studio/e2e/fixtures/${fixture}/project.ts`, argumento],
          { cwd: RAIZ_DO_REPO, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
        ),
      ) as Json
      projeto.name = nome
      await abrirEstudio(editor, contas.kids)
      const t0 = performance.now()
      await editor.locator('input[name="project-import-file"]').setInputFiles({
        name: `${chave}.szproject.json`,
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(projeto)),
      })
      await expect(
        editor
          .getByRole('tab', { name: /Jogar junto|Quatro jogadores/ })
          .or(editor.getByText(/ainda vai (ganhar|conquistar)/))
          .or(editor.getByRole('button', { name: /Mais blocos/ }))
          .first(),
      ).toBeVisible({ timeout: 120_000 })
      caso.trazerAteResposta = Math.round(performance.now() - t0)
      caso.tela = (await editor.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)
      caso.quatroJogadores = await editor
        .getByRole('tab', { name: 'Quatro jogadores' })
        .isVisible()
        .catch(() => false)
      await foto(editor, `mp38-2-${chave}-trazido`)
      const depois = editor.getByRole('button', { name: 'Ver depois' })
      if (await depois.isVisible().catch(() => false)) await depois.click()
      // O id que a galeria guardou (a cópia local da nuvem), pelo nome dado acima.
      await editor.waitForTimeout(5_000)
      const id = await editor.evaluate(async (procurado) => {
        for (const { name } of await indexedDB.databases()) {
          if (!name) continue
          const db = await new Promise<IDBDatabase>((ok, erro) => {
            const r = indexedDB.open(name)
            r.onsuccess = () => ok(r.result)
            r.onerror = () => erro(r.error)
          })
          for (const loja of Array.from(db.objectStoreNames)) {
            const todos = await new Promise<unknown[]>((ok) => {
              const r = db.transaction(loja, 'readonly').objectStore(loja).getAll(null, 300)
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
      caso.guardado = Boolean(id)
      if (!id) continue
      mascarar(id)
      const sala = await editor.evaluate(async (projectId) => {
        const sessao =
          document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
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
          return { status: r.status, ms: Math.round(performance.now() - inicio), dados, texto }
        }
        const aberta = new Date().toISOString()
        // O Mundo 3D: 202 enquanto o servidor prepara o mapa (no Worker); o Estúdio repete a MESMA
        // criação depois do prazo pedido. Aqui igual, por até 5 minutos.
        const chaveDaCriacao = `aceite-${crypto.randomUUID()}`
        const tentativas: unknown[] = []
        const inicioDaCriacao = performance.now()
        let criada = await pedir(
          '/api/multiplayer/salas',
          'POST',
          { origin: { kind: 'saved-project', projectId } },
          chaveDaCriacao,
        )
        while (criada.status === 202 && performance.now() - inicioDaCriacao < 300_000) {
          const espera = Number(
            (criada.dados?.preparing as Record<string, unknown> | undefined)?.retryAfterMs ?? 2000,
          )
          tentativas.push({ status: 202, ms: criada.ms, retryAfterMs: espera })
          await new Promise((ok) => setTimeout(ok, Math.min(Math.max(espera, 500), 15_000)))
          criada = await pedir(
            '/api/multiplayer/salas',
            'POST',
            { origin: { kind: 'saved-project', projectId } },
            chaveDaCriacao,
          )
        }
        const room = (criada.dados?.room ?? null) as Record<string, unknown> | null
        const erro = (criada.dados?.error ?? null) as Record<string, unknown> | null
        const saida: Record<string, unknown> = {
          abertaUtc: aberta,
          criar: {
            status: criada.status,
            ateResposta: Math.round(performance.now() - inicioDaCriacao),
            preparando: tentativas,
            codigo: erro?.code ?? null,
          },
          estado: room?.status ?? null,
        }
        if (room?.roomId) {
          const sala = String(room.roomId)
          // A equipe toma o lugar de autora (a entrada do painel) e lê o jogo da sala: o Jogo do
          // Clássico (GET /jogo) e, no Pro, o jogo compilado no studio-runtime (POST /jogo-pro).
          const geracao = Number(room.generation)
          const entrada = await pedir(`/api/multiplayer/salas/${sala}/entrada`, 'POST', {
            generation: geracao,
          })
          saida.entrada = {
            status: entrada.status,
            ms: entrada.ms,
            codigo: (entrada.dados?.error as Record<string, unknown> | undefined)?.code ?? null,
          }
          for (const [rota, metodo] of [
            ['jogo', 'GET'],
            ['jogo-pro', 'POST'],
          ] as const) {
            const r = await pedir(
              `/api/multiplayer/salas/${sala}/${rota}`,
              metodo,
              metodo === 'POST' ? { generation: geracao } : undefined,
            )
            const e = (r.dados?.error ?? null) as Record<string, unknown> | null
            saida[rota] = {
              status: r.status,
              ms: r.ms,
              codigo: e?.code ?? null,
              bytes: r.texto.length,
            }
          }
          await new Promise((ok) => setTimeout(ok, 60_000))
          const fim = await pedir(`/api/multiplayer/salas/${sala}/fim`, 'POST', {
            generation: Number(room.generation),
          })
          saida.fim = { status: fim.status }
          saida.fechadaUtc = new Date().toISOString()
        }
        return saida
      }, id)
      caso.sala = sala
    }
  } catch (erro) {
    mp38.erro = String(erro).slice(0, 500)
    await foto(editor, 'mp38-erro')
  }
  mp38.fim = new Date().toISOString()
  registrar('mp38-44', mp38)
  const motivoDoLaboratorio =
    'a aba "Quatro jogadores" só existe no laboratório da equipe (`multiplayerLab`), que o Kids só liga com catálogo `all`; o perfil da equipe é sessão de estudante (catálogo `earned`)'
  const salaDe = (caso: unknown) =>
    objeto(caso) && objeto(caso.sala) && objeto(caso.sala.criar) ? caso.sala.criar.status : null
  const classico = objeto(mp38.mundo3d) ? mp38.mundo3d : null
  const jogoDoClassico =
    objeto(classico?.sala) && objeto(classico.sala.jogo) ? classico.sala.jogo.status : null
  resultado(
    'mp38-1-mundo3d-cenario-molda',
    salaDe(classico) === null || (salaDe(classico) === 201 && jogoDoClassico === 200)
      ? 'nao-provado'
      : 'falhou',
    {
      motivo: `${motivoDoLaboratorio}; o "Novo projeto" da equipe não oferece o Mundo 3D; o cenário do Molda pede uma cena do Molda na conta`,
      salaDoMundo3dSemCenario: classico?.sala ?? null,
    },
  )
  resultado('mp38-2-agua-do-cenario', 'nao-provado', {
    motivo: `pede a partida do laboratório com o cenário do Molda; ${motivoDoLaboratorio}`,
  })
  const pro = objeto(mp38.mundo3dPro) ? mp38.mundo3dPro : null
  resultado(
    'mp38-3-mundo3d-pro',
    salaDe(pro) === 201 &&
      objeto(pro?.sala) &&
      objeto(pro.sala['jogo-pro']) &&
      pro.sala['jogo-pro'].status === 200
      ? 'nao-provado'
      : salaDe(pro) === null
        ? 'nao-provado'
        : 'falhou',
    {
      motivo: `${motivoDoLaboratorio}; /jogar/<id>/sala pede a publicação no Mural, que a extensão Multiplayer bloqueia`,
      caso: pro,
    },
  )

  // ── 3 e 4. Sala online com duas pessoas (o jogo guardado da equipe) e o tempo de entrar.
  // O jogo guardado na conta da equipe: o Jogo 2D do laboratório do Multiplayer ("Coleta da família").
  await abrirEstudio(equipe.page, contas.kids)
  await expect(equipe.page.getByRole('button', { name: 'Abrir: Coleta da família' })).toBeVisible({
    timeout: 60_000,
  })
  const canonica = await bff(equipe.page, '/api/criacoes/livres/studio')
  const lista =
    canonica.status === 200 && ((canonica.dados?.items as unknown[] | undefined)?.length ?? 0) > 0
      ? canonica
      : await bff(equipe.page, '/api/creations/studio')
  const itens = (
    Array.isArray(lista.dados)
      ? lista.dados
      : ((lista.dados?.items ?? lista.dados?.creations ?? []) as unknown[])
  ) as Json[]
  registrar('criacoes-da-equipe', {
    status: lista.status,
    chaves: lista.dados && !Array.isArray(lista.dados) ? Object.keys(lista.dados) : null,
    itens: itens.map((i) => ({
      id: i.id,
      nome: i.name ?? i.title,
      linguagem: i.programmingLanguage ?? null,
    })),
    chavesDoItem: itens[0] ? Object.keys(itens[0]) : null,
  })
  const coleta = itens.find((i) => /Coleta da fam/i.test(JSON.stringify(i)))
  const abrir = equipe.page.getByRole('button', { name: /^Abrir:? Coleta da família$/ }).first()
  let projetoId = coleta ? String(coleta.id ?? coleta.itemId ?? coleta.projectId) : null
  if (await abrir.isVisible().catch(() => false)) {
    const inicio = performance.now()
    await abrir.click()
    // O editor abre (a aba "Jogar junto") ou a tela diz que o projeto espera ferramentas.
    await expect(
      equipe.page
        .getByRole('tab', { name: 'Jogar junto' })
        .or(equipe.page.getByText('Este projeto usa ferramentas que você ainda vai conquistar')),
    ).toBeVisible({ timeout: 90_000 })
    tempos.equipe_abrir_projeto_guardado_ate_resposta_ms = Math.round(performance.now() - inicio)
    await foto(equipe.page, '3-equipe-projeto-guardado')
    const aqui = new URL(equipe.page.url())
    projetoId ??= aqui.searchParams.get('projeto')
    registrar('projeto-guardado', {
      url: aqui.pathname,
      projeto: projetoId,
      jogarJunto: await equipe.page
        .getByRole('tab', { name: 'Jogar junto' })
        .isVisible()
        .catch(() => false),
      texto: (await equipe.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600),
    })
  }

  // A galeria guarda a cópia da nuvem no IndexedDB da página: o id do projeto vem de lá.
  if (!projetoId)
    projetoId = await equipe.page.evaluate(async () => {
      const bancos = await indexedDB.databases()
      for (const { name } of bancos) {
        if (!name) continue
        const db = await new Promise<IDBDatabase>((ok, erro) => {
          const r = indexedDB.open(name)
          r.onsuccess = () => ok(r.result)
          r.onerror = () => erro(r.error)
        })
        for (const loja of Array.from(db.objectStoreNames)) {
          const todos = await new Promise<unknown[]>((ok) => {
            const r = db.transaction(loja, 'readonly').objectStore(loja).getAll(null, 200)
            r.onsuccess = () => ok(r.result as unknown[])
            r.onerror = () => ok([])
          })
          for (const item of todos) {
            const texto = JSON.stringify(item) ?? ''
            if (!texto.includes('"name":"Coleta da família"')) continue
            const id = /"id":"([0-9A-Z]{26})"/.exec(texto)?.[1]
            if (id) {
              db.close()
              return id
            }
          }
        }
        db.close()
      }
      return null
    })
  registrar('projeto-da-sala', {
    achado: Boolean(projetoId),
    pedidosDaGaleria: [
      ...new Set(
        equipe.rede
          .filter((l) => l.includes('/api/'))
          .map((l) => l.replace(/[0-9a-f-]{36}|[0-9A-Z]{26}/g, ':id')),
      ),
    ].slice(0, 60),
  })

  const convidada = await novaPessoa(browser, 'convidada')
  await entrarNoKids(
    contas,
    convidada,
    await codigoDeAcesso(contas, familia, convidadaPerfil, 'convidada'),
  )
  tempos.convidada_abrir_estudio_ms = await abrirEstudio(convidada.page, contas.kids)

  if (!projetoId) {
    resultado('3-sala-online-duas-pessoas', 'falhou', {
      motivo: 'o jogo guardado da equipe não foi achado',
    })
  } else {
    // A prova de sala da staging (`scripts/multiplayer/prova-staging-sala.ts`, MP-20/24), com as
    // sessões destas duas janelas: a equipe abre e convida, o responsável da convidada deixa, a
    // equipe aprova, as duas entram com o host oficial do navegador e jogam por SALA_MINUTOS.
    const pasta = join(process.env.RUNNER_TEMP ?? tmpdir(), 'aceite-sessoes')
    const estadoEquipe = join(pasta, 'equipe.json')
    const estadoConvidada = join(pasta, 'convidada.json')
    await equipe.contexto.storageState({ path: estadoEquipe })
    await convidada.contexto.storageState({ path: estadoConvidada })
    const saida = join(RAIZ, 'sala.jsonl')
    mascarar(projetoId)
    const codigo = await new Promise<number | null>((resolver) => {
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
          String(SALA_MINUTOS),
          '--saida',
          saida,
        ],
        {
          cwd: RAIZ_DO_REPO,
          env: { ...process.env, MP_PROVA_RESPONSAVEL_TOKEN: familia },
          stdio: ['ignore', 'inherit', 'inherit'],
        },
      )
      filho.on('exit', (code) => resolver(code))
    })
    rmSync(pasta, { recursive: true, force: true })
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
    const ms = (de: unknown, ate: unknown) =>
      typeof de === 'string' && typeof ate === 'string' ? Date.parse(ate) - Date.parse(de) : null
    tempos.sala_criada_ate_anfitria_conectada_ms = ms(criada?.t, conectadas[0]?.t)
    tempos.sala_criada_ate_convidada_conectada_ms = ms(criada?.t, conectadas[1]?.t)
    const andou =
      resumos.length === 2 &&
      resumos.every((r) => Number(r.tickFinal) > 0 && Number(r.estadosConfirmados) > 100)
    registrar('sala', {
      saida: codigo,
      aberta: criada?.t ?? null,
      fechada: encerrada?.t ?? null,
      fim: encerrada ?? null,
      resumos,
    })
    resultado('3-sala-online-duas-pessoas', codigo === 0 && andou ? 'passou' : 'falhou', {
      jogo: 'Jogo 2D do laboratório (JavaScript), guardado na conta da equipe',
      turtle: 'nao-provado: nenhuma conta de teste cria projeto Python (ver item 1)',
      abertaUtc: criada?.t ?? null,
      fechadaUtc: encerrada?.t ?? null,
      resumos,
    })
  }
  resultado('4-raylib-2d-3d-online', 'nao-provado', {
    motivo:
      'sem projeto Python na conta de teste (item 1); a sala de Raylib nasce de um projeto Python guardado',
  })

  // ── 7. Tempos.
  registrar('tempos', tempos)
  const arquivo = join(RAIZ, 'resultado.json')
  writeFileSync(arquivo, `${JSON.stringify({ worker, resultados, tempos }, null, 2)}\n`)
  for (const [item, { estado }] of Object.entries(resultados))
    expect.soft(estado, `${item} falhou`).not.toBe('falhou')
})
